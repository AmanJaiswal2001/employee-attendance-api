const { Sequelize } = require('sequelize');
const config = require('./index');

/**
 * Single Sequelize instance shared by all models.
 * Dates are stored in UTC; "today" is calculated in APP_TIMEZONE (see utils/date.js).
 */
const sequelize = new Sequelize(config.db.name, config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  logging: false,
  define: {
    underscored: true, // createdAt -> created_at in MySQL
    timestamps: true,
  },
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
});

module.exports = sequelize;
