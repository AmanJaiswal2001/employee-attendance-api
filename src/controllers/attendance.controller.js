const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, getPagination } = require('../utils/response');
const attendanceService = require('../services/attendance.service');

const checkIn = asyncHandler(async (req, res) => {
  const record = await attendanceService.checkIn(req.user, req.body.notes);
  sendSuccess(res, { statusCode: 201, message: 'Checked in successfully', data: record });
});

const checkOut = asyncHandler(async (req, res) => {
  const record = await attendanceService.checkOut(req.user, req.body.notes);
  sendSuccess(res, { message: 'Checked out successfully', data: record });
});

const today = asyncHandler(async (req, res) => {
  const record = await attendanceService.getToday(req.user);
  sendSuccess(res, {
    message: record ? "Today's attendance fetched" : 'Not checked in today',
    data: record,
  });
});

const myAttendance = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.query);
  const { rows, count } = await attendanceService.listMyAttendance(req.user, req.query, pagination);
  sendSuccess(res, { message: 'Attendance fetched', data: rows, meta: pagination.buildMeta(count) });
});

const list = asyncHandler(async (req, res) => {
  const pagination = getPagination(req.query);
  const { rows, count } = await attendanceService.listAttendance(req.user, req.query, pagination);
  sendSuccess(res, { message: 'Attendance fetched', data: rows, meta: pagination.buildMeta(count) });
});

module.exports = { checkIn, checkOut, today, myAttendance, list };
