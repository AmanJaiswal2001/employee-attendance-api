const { matchedData } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, getPagination } = require('../utils/response');
const employeeService = require('../services/employee.service');

// matchedData() returns only the fields that passed validation, so a client
// cannot sneak in extra columns (e.g. "id") through the request body.
const bodyData = (req) => matchedData(req, { locations: ['body'] });

const create = asyncHandler(async (req, res) => {
  const employee = await employeeService.createEmployee(bodyData(req));
  sendSuccess(res, { statusCode: 201, message: 'Employee created', data: employee });
});

const list = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.query);
  const { rows, count } = await employeeService.listEmployees(req.user, req.query, pagination);
  sendSuccess(res, { message: 'Employees fetched', data: rows, meta: pagination.buildMeta(count) });
});

const getById = asyncHandler(async (req, res) => {
  const employee = await employeeService.getEmployeeById(req.params.id, req.user);
  sendSuccess(res, { message: 'Employee fetched', data: employee });
});

const update = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployee(req.params.id, bodyData(req));
  sendSuccess(res, { message: 'Employee updated', data: employee });
});

const remove = asyncHandler(async (req, res) => {
  await employeeService.deactivateEmployee(req.params.id, req.user);
  sendSuccess(res, { message: 'Employee deactivated' });
});

module.exports = { create, list, getById, update, remove };
