const { Op, fn, col } = require('sequelize');
const config = require('../config');
const { sequelize, Leave, Employee } = require('../models');
const ApiError = require('../utils/ApiError');
const { today, countWorkingDays } = require('../utils/date');
const { canAccessEmployee } = require('./employee.service');

const personAttributes = ['id', 'employeeCode', 'firstName', 'lastName', 'department', 'managerId'];
const includes = [
  { model: Employee, as: 'employee', attributes: personAttributes },
  { model: Employee, as: 'reviewer', attributes: ['id', 'firstName', 'lastName', 'role'] },
];

/**
 * Leave balance for one year. Pending requests are counted as "pending" and are
 * also reserved from the available days, so an employee cannot apply for more
 * than their allowance by sending many requests at once.
 */
const getBalance = async (employeeId, year = Number(today().slice(0, 4)), transaction = undefined) => {
  const rows = await Leave.findAll({
    attributes: ['leaveType', 'status', [fn('SUM', col('total_days')), 'days']],
    where: {
      employeeId,
      status: { [Op.in]: ['approved', 'pending'] },
      startDate: { [Op.between]: [`${year}-01-01`, `${year}-12-31`] },
    },
    group: [col('leave_type'), col('status')],
    raw: true,
    transaction,
  });

  const balance = {};
  for (const type of Leave.LEAVE_TYPES) {
    const allowed = config.leaveAllowance[type] ?? null; // null = unlimited (unpaid)
    const used = Number(rows.find((r) => r.leaveType === type && r.status === 'approved')?.days || 0);
    const pending = Number(rows.find((r) => r.leaveType === type && r.status === 'pending')?.days || 0);
    balance[type] = {
      allowed,
      used,
      pending,
      available: allowed === null ? null : Math.max(allowed - used - pending, 0),
    };
  }
  return { year, balance };
};

const applyLeave = async (user, { leaveType, startDate, endDate, reason }) => {
  if (startDate < today()) throw ApiError.badRequest('Leave cannot start in the past');
  if (startDate.slice(0, 4) !== endDate.slice(0, 4)) {
    throw ApiError.badRequest('A leave request cannot span two calendar years. Please split it.');
  }

  const totalDays = countWorkingDays(startDate, endDate);
  if (totalDays === 0) throw ApiError.badRequest('Selected dates contain no working days');

  // The checks and the insert run in one transaction that first locks the employee's row.
  // Parallel requests from the same employee therefore wait for each other, so a
  // double click cannot create two leaves or exceed the balance.
  const leaveId = await sequelize.transaction(async (transaction) => {
    await Employee.findByPk(user.id, { attributes: ['id'], transaction, lock: transaction.LOCK.UPDATE });

    // Overlap check: any pending/approved leave that touches the requested range.
    const overlapping = await Leave.findOne({
      where: {
        employeeId: user.id,
        status: { [Op.in]: ['pending', 'approved'] },
        startDate: { [Op.lte]: endDate },
        endDate: { [Op.gte]: startDate },
      },
      transaction,
    });
    if (overlapping) {
      throw ApiError.conflict(
        `You already have a ${overlapping.status} leave from ${overlapping.startDate} to ${overlapping.endDate}`
      );
    }

    if (leaveType !== 'unpaid') {
      const { balance } = await getBalance(user.id, Number(startDate.slice(0, 4)), transaction);
      if (totalDays > balance[leaveType].available) {
        throw ApiError.badRequest(
          `Insufficient ${leaveType} leave balance. Requested ${totalDays}, available ${balance[leaveType].available}`
        );
      }
    }

    const leave = await Leave.create(
      { employeeId: user.id, leaveType, startDate, endDate, totalDays, reason },
      { transaction }
    );
    return leave.id;
  });

  return Leave.findByPk(leaveId, { include: includes });
};

/**
 * Changes the status only if it is still what we read a moment ago.
 * If two people act on the same leave at once, the first wins and the other gets 409.
 */
const changeStatus = async (leave, changes) => {
  const [updated] = await Leave.update(changes, { where: { id: leave.id, status: leave.status } });
  if (updated === 0) throw ApiError.conflict('This leave was just updated by someone else. Please reload it.');
  return Leave.findByPk(leave.id, { include: includes });
};

const buildFilters = (query) => {
  const where = {};
  if (query.status) where.status = query.status;
  if (query.leaveType) where.leaveType = query.leaveType;
  if (query.from) where.endDate = { [Op.gte]: query.from };
  if (query.to) where.startDate = { [Op.lte]: query.to };
  return where;
};

const listMyLeaves = (user, query, { limit, offset }) =>
  Leave.findAndCountAll({
    where: { ...buildFilters(query), employeeId: user.id },
    include: includes,
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });

/** Admin: every leave. Manager: leaves of their direct reports. */
const listLeaves = (user, query, { limit, offset }) => {
  const where = buildFilters(query);
  if (query.employeeId) where.employeeId = query.employeeId;

  const [employeeInclude, reviewerInclude] = includes;
  const scopedEmployee =
    user.role === 'manager' ? { ...employeeInclude, where: { managerId: user.id } } : employeeInclude;

  return Leave.findAndCountAll({
    where,
    include: [scopedEmployee, reviewerInclude],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
  });
};

const getLeaveById = async (id, user) => {
  const leave = await Leave.findByPk(id, { include: includes });
  if (!leave) throw ApiError.notFound('Leave request not found');
  if (!canAccessEmployee(user, leave.employee)) throw ApiError.forbidden();
  return leave;
};

/** Employee cancels their own leave: allowed while pending, or approved but not started yet. */
const cancelLeave = async (id, user) => {
  const leave = await Leave.findByPk(id);
  if (!leave) throw ApiError.notFound('Leave request not found');
  if (leave.employeeId !== user.id) throw ApiError.forbidden('You can only cancel your own leave requests');

  const cancellable = leave.status === 'pending' || (leave.status === 'approved' && leave.startDate > today());
  if (!cancellable) throw ApiError.badRequest(`A ${leave.status} leave cannot be cancelled`);

  return changeStatus(leave, { status: 'cancelled' });
};

/** Manager/admin approves or rejects a pending leave. */
const reviewLeave = async (id, reviewer, { status, comment }) => {
  const leave = await Leave.findByPk(id, { include: includes });
  if (!leave) throw ApiError.notFound('Leave request not found');
  if (leave.employeeId === reviewer.id) throw ApiError.forbidden('You cannot review your own leave request');
  if (reviewer.role === 'manager' && leave.employee.managerId !== reviewer.id) {
    throw ApiError.forbidden('You can only review leaves of your own team members');
  }
  if (leave.status !== 'pending') throw ApiError.badRequest(`Leave is already ${leave.status}`);

  return changeStatus(leave, {
    status,
    reviewedBy: reviewer.id,
    reviewedAt: new Date(),
    reviewComment: comment || null,
  });
};

module.exports = {
  getBalance,
  applyLeave,
  listMyLeaves,
  listLeaves,
  getLeaveById,
  cancelLeave,
  reviewLeave,
};
