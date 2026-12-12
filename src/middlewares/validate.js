const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Runs after the express-validator rules of a route.
 * If any rule failed, responds 400 with a list of { field, message }.
 */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return next(ApiError.badRequest('Validation failed', errors));
};

module.exports = validate;
