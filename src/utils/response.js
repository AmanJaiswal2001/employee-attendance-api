/**
 * Every successful response has the same shape:
 * { success: true, message, data, meta? }
 */
const sendSuccess = (res, { statusCode = 200, message = 'Success', data = null, meta } = {}) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

/**
 * Reads ?page=&limit= from the query string and returns Sequelize options + a meta builder.
 */
const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  return {
    page,
    limit,
    offset: (page - 1) * limit,
    buildMeta: (total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) }),
  };
};

module.exports = { sendSuccess, getPagination };
