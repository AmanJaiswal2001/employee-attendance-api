const {
  UniqueConstraintError,
  ValidationError,
  ForeignKeyConstraintError,
  DatabaseError,
} = require('sequelize');
const ApiError = require('../utils/ApiError');
const config = require('../config');

/** 404 for any route that does not exist. */
const notFound = (req, res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

/**
 * Global error handler: every error in the app ends up here and is returned as
 * { success: false, message, errors? }. Unknown errors become 500 and their
 * details are hidden in production.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err instanceof UniqueConstraintError) {
    const fields = err.errors.map((e) => e.path).join(', ');
    error = ApiError.conflict(`A record with this ${fields} already exists`);
  } else if (err instanceof ForeignKeyConstraintError) {
    error = ApiError.badRequest('Referenced record does not exist');
  } else if (err instanceof ValidationError) {
    error = ApiError.badRequest(
      'Validation failed',
      err.errors.map((e) => ({ field: e.path, message: e.message }))
    );
  } else if (err.type === 'entity.parse.failed') {
    error = ApiError.badRequest('Request body is not valid JSON');
  } else if (!(err instanceof ApiError)) {
    // Unexpected error: log it, send a generic message.
    console.error(err);
    const message =
      config.env === 'production' || err instanceof DatabaseError ? 'Internal server error' : err.message;
    error = new ApiError(500, message);
  }

  const body = { success: false, message: error.message };
  if (error.errors) body.errors = error.errors;
  res.status(error.statusCode).json(body);
};

module.exports = { notFound, errorHandler };
