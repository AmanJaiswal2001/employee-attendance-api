const { matchedData } = require('express-validator');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, getPagination } = require('../utils/response');
const leaveService = require('../services/leave.service');

const apply = asyncHandler(async (req, res) => {
  const leave = await leaveService.applyLeave(req.user, matchedData(req, { locations: ['body'] }));
  sendSuccess(res, { statusCode: 201, message: 'Leave applied successfully', data: leave });
});

const balance = asyncHandler(async (req, res) => {
  const data = await leaveService.getBalance(req.user.id, req.query.year);
  sendSuccess(res, { message: 'Leave balance fetched', data });
});

const myLeaves = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.query);
  const { rows, count } = await leaveService.listMyLeaves(req.user, req.query, pagination);
  sendSuccess(res, { message: 'Leaves fetched', data: rows, meta: pagination.buildMeta(count) });
});

const list = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.query);
  const { rows, count } = await leaveService.listLeaves(req.user, req.query, pagination);
  sendSuccess(res, { message: 'Leaves fetched', data: rows, meta: pagination.buildMeta(count) });
});

const getById = asyncHandler(async (req, res) => {
  const leave = await leaveService.getLeaveById(req.params.id, req.user);
  sendSuccess(res, { message: 'Leave fetched', data: leave });
});

const cancel = asyncHandler(async (req, res) => {
  const leave = await leaveService.cancelLeave(req.params.id, req.user);
  sendSuccess(res, { message: 'Leave cancelled', data: leave });
});

const review = asyncHandler(async (req, res) => {
  const leave = await leaveService.reviewLeave(req.params.id, req.user, req.body);
  sendSuccess(res, { message: `Leave ${leave.status}`, data: leave });
});

module.exports = { apply, balance, myLeaves, list, getById, cancel, review };
