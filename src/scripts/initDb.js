/**
 * Creates the MySQL database (if missing) and all tables from the Sequelize models.
 * Usage: npm run db:init
 * (database/schema.sql contains the same structure as plain SQL.)
 */
const mysql = require('mysql2/promise');
const config = require('../config');

const run = async () => {
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
  });
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${config.db.name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await connection.end();
  console.log(`Database "${config.db.name}" is ready`);

  // Load models only after the database exists.
  const { sequelize } = require('../models');
  await sequelize.sync();
  console.log('Tables created: employees, attendance, leaves');
  await sequelize.close();
};

run().catch((err) => {
  console.error('Database init failed:', err.message);
  process.exit(1);
});
