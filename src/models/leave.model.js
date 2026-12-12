const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const LEAVE_TYPES = ['casual', 'sick', 'earned', 'unpaid'];
const LEAVE_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'];

/**
 * A leave request. Starts as "pending"; a manager/admin moves it to approved/rejected,
 * or the employee cancels it while it is still pending.
 */
const Leave = sequelize.define(
  'Leave',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    employeeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    leaveType: { type: DataTypes.ENUM(...LEAVE_TYPES), allowNull: false },
    startDate: { type: DataTypes.DATEONLY, allowNull: false },
    endDate: { type: DataTypes.DATEONLY, allowNull: false },
    totalDays: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    reason: { type: DataTypes.STRING(500), allowNull: false },
    status: { type: DataTypes.ENUM(...LEAVE_STATUSES), allowNull: false, defaultValue: 'pending' },
    reviewedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    reviewedAt: { type: DataTypes.DATE, allowNull: true },
    reviewComment: { type: DataTypes.STRING(255), allowNull: true },
  },
  {
    tableName: 'leaves',
    indexes: [{ fields: ['employee_id', 'status'] }, { fields: ['start_date', 'end_date'] }],
  }
);

Leave.LEAVE_TYPES = LEAVE_TYPES;
Leave.LEAVE_STATUSES = LEAVE_STATUSES;

module.exports = Leave;
