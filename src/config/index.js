require('dotenv').config();

/**
 * Central place for all configuration. Every other file reads settings from here,
 * never from process.env directly, so missing values are caught in one spot.
 */
const required = ['DB_NAME', 'DB_USER', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || '',
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@company.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
  },

  // Yearly leave allowance per leave type (days). "unpaid" has no limit.
  leaveAllowance: {
    casual: 12,
    sick: 10,
    earned: 15,
  },

  // Work-hour thresholds used to mark attendance status on check-out.
  attendance: {
    fullDayHours: 8,
    halfDayHours: 4,
  },
};
