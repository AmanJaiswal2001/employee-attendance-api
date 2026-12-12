const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const STATUSES = ['present', 'half_day', 'short_day'];

/**
 * One row per employee per day. Check-in creates the row, check-out completes it.
 * The unique index (employee_id, date) guarantees only one check-in per day,
 * even if two requests arrive at the same time.
 */
const Attendance = sequelize.define(
  'Attendance',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    employeeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    date: { type: DataTypes.DATEONLY, allowNull: false },
    checkIn: { type: DataTypes.DATE, allowNull: false },
    checkOut: { type: DataTypes.DATE, allowNull: true },
    workHours: { type: DataTypes.DECIMAL(5, 2), allowNull: true },
    status: { type: DataTypes.ENUM(...STATUSES), allowNull: true },
    notes: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: 'attendance',
    indexes: [{ unique: true, fields: ['employee_id', 'date'], name: 'uq_attendance_employee_date' }],
  }
);

Attendance.STATUSES = STATUSES;

module.exports = Attendance;
