const jwt = require('jsonwebtoken');
const config = require('../config');
const { Employee } = require('../models');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Authentication: checks the "Authorization: Bearer <token>" header,
 * verifies the JWT and loads the employee into req.user.
 * The employee is re-loaded from the DB on every request, so a deactivated
 * account or a changed role takes effect immediately.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw ApiError.unauthorized('Authentication token missing. Use "Authorization: Bearer <token>"');
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token');
  }

  const employee = await Employee.findByPk(payload.id);
  if (!employee || !employee.isActive) {
    throw ApiError.unauthorized('Account not found or deactivated');
  }

  req.user = employee;
  next();
});

/**
 * Authorization: allows the request only if the logged-in user has one of the given roles.
 * Usage: router.post('/', authenticate, authorize('admin'), handler)
 */
const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden());
    }
    return next();
  };

module.exports = { authenticate, authorize };
