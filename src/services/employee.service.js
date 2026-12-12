const { Op } = require('sequelize');
const { Employee } = require('../models');
const ApiError = require('../utils/ApiError');

const managerInclude = {
  model: Employee,
  as: 'manager',
  attributes: ['id', 'employeeCode', 'firstName', 'lastName', 'email'],
};

/**
 * Who can see an employee's data:
 *  - admin: everyone
 *  - manager: themselves and their direct reports
 *  - employee: only themselves
 */
const canAccessEmployee = (user, employee) =>
  user.role === 'admin' ||
  user.id === employee.id ||
  (user.role === 'manager' && employee.managerId === user.id);

const assertValidManager = async (managerId, employeeId) => {
  if (managerId === undefined || managerId === null) return;
  if (employeeId && Number(managerId) === Number(employeeId)) {
    throw ApiError.badRequest('An employee cannot be their own manager');
  }
  const manager = await Employee.findByPk(managerId);
  if (!manager || !manager.isActive) throw ApiError.badRequest('Manager not found or inactive');
  if (!['manager', 'admin'].includes(manager.role)) {
    throw ApiError.badRequest('Assigned manager must have the role "manager" or "admin"');
  }
};

/** Generates the next code like EMP0007 when the admin does not provide one. */
const generateEmployeeCode = async () => {
  const last = await Employee.findOne({ order: [['id', 'DESC']], attributes: ['id'] });
  return `EMP${String((last ? last.id : 0) + 1).padStart(4, '0')}`;
};

const createEmployee = async (data) => {
  await assertValidManager(data.managerId);
  const employeeCode = data.employeeCode || (await generateEmployeeCode());
  const employee = await Employee.create({ ...data, employeeCode });
  return getEmployeeById(employee.id);
};

const listEmployees = async (user, query, { limit, offset }) => {
  const where = {};

  if (user.role === 'manager') where.managerId = user.id; // managers see only their team
  if (query.department) where.department = query.department;
  if (query.role) where.role = query.role;
  if (query.isActive !== undefined) where.isActive = query.isActive === 'true';
  if (query.search) {
    const term = `%${query.search}%`;
    where[Op.or] = [
      { firstName: { [Op.like]: term } },
      { lastName: { [Op.like]: term } },
      { email: { [Op.like]: term } },
      { employeeCode: { [Op.like]: term } },
    ];
  }

  return Employee.findAndCountAll({
    where,
    include: [managerInclude],
    order: [['id', 'ASC']],
    limit,
    offset,
  });
};

const getEmployeeById = async (id, user) => {
  const employee = await Employee.findByPk(id, { include: [managerInclude] });
  if (!employee) throw ApiError.notFound('Employee not found');
  if (user && !canAccessEmployee(user, employee)) throw ApiError.forbidden();
  return employee;
};

const updateEmployee = async (id, data) => {
  const employee = await Employee.findByPk(id);
  if (!employee) throw ApiError.notFound('Employee not found');
  if (data.managerId !== undefined) await assertValidManager(data.managerId, id);

  await employee.update(data);
  return getEmployeeById(id);
};

/**
 * Soft delete: the account is deactivated instead of removed, so its attendance
 * and leave history is kept for reports.
 */
const deactivateEmployee = async (id, currentUser) => {
  if (Number(id) === currentUser.id) throw ApiError.badRequest('You cannot deactivate your own account');
  const employee = await Employee.findByPk(id);
  if (!employee) throw ApiError.notFound('Employee not found');
  await employee.update({ isActive: false });
};

module.exports = {
  canAccessEmployee,
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  deactivateEmployee,
};
