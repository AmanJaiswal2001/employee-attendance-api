const { Op } = require('sequelize');
const config = require('../config');
const { Attendance, Leave, Employee } = require('../models');
const ApiError = require('../utils/ApiError');
const { today } = require('../utils/date');

const employeeInclude = {
  model: Employee,
  as: 'employee',
  attributes: ['id', 'employeeCode', 'firstName', 'lastName', 'department', 'managerId'],
};

const statusFromHours = (hours) => {
  if (hours >= config.attendance.fullDayHours) return 'present';
  if (hours >= config.attendance.halfDayHours) return 'half_day';
  return 'short_day';
};

const checkIn = async (user, notes) => {
  const date = today();

  // An employee on approved leave today should not be checking in.
  const onLeave = await Leave.findOne({
    where: {
      employeeId: user.id,
      status: 'approved',
      startDate: { [Op.lte]: date },
      endDate: { [Op.gte]: date },
    },
  });
  if (onLeave) throw ApiError.badRequest('You are on approved leave today and cannot check in');

  const existing = await Attendance.findOne({ where: { employeeId: user.id, date } });
  if (existing) throw ApiError.conflict('You have already checked in today');

  // The unique (employee_id, date) index also protects against double clicks / parallel requests.
  return Attendance.create({ employeeId: user.id, date, checkIn: new Date(), notes });
};

const checkOut = async (user, notes) => {
  const record = await Attendance.findOne({ where: { employeeId: user.id, date: today() } });
  if (!record) throw ApiError.badRequest('You have not checked in today');
  if (record.checkOut) throw ApiError.conflict('You have already checked out today');

  const checkOutTime = new Date();
  const hours = (checkOutTime - new Date(record.checkIn)) / (1000 * 60 * 60);

  await record.update({
    checkOut: checkOutTime,
    workHours: hours.toFixed(2),
    status: statusFromHours(hours),
    notes: notes ?? record.notes,
  });
  return record;
};

const getToday = (user) => Attendance.findOne({ where: { employeeId: user.id, date: today() } });

const buildDateFilter = (from, to) => {
  if (!from && !to) return undefined;
  const filter = {};
  if (from) filter[Op.gte] = from;
  if (to) filter[Op.lte] = to;
  return filter;
};

const listMyAttendance = (user, query, { limit, offset }) => {
  const where = { employeeId: user.id };
  const date = buildDateFilter(query.from, query.to);
  if (date) where.date = date;
  if (query.status) where.status = query.status;

  return Attendance.findAndCountAll({ where, order: [['date', 'DESC']], limit, offset });
};

/** Admin: all employees. Manager: only their direct reports. */
const listAttendance = (user, query, { limit, offset }) => {
  const where = {};
  const date = buildDateFilter(query.from, query.to);
  if (date) where.date = date;
  if (query.status) where.status = query.status;
  if (query.employeeId) where.employeeId = query.employeeId;

  const include = { ...employeeInclude };
  if (user.role === 'manager') include.where = { managerId: user.id };

  return Attendance.findAndCountAll({
    where,
    include: [include],
    order: [['date', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });
};

module.exports = { checkIn, checkOut, getToday, listMyAttendance, listAttendance };
