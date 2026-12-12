const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/auth.service');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body.email, req.body.password);
  sendSuccess(res, { message: 'Login successful', data: result });
});

const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Profile fetched', data: req.user });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  sendSuccess(res, { message: 'Password changed successfully' });
});

module.exports = { login, me, changePassword };
