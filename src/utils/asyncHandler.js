/**
 * Wraps an async route handler so any thrown error / rejected promise
 * goes to Express's error middleware instead of crashing the app.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
