const sequelize = require('../config/database');
const Employee = require('./employee.model');
const Attendance = require('./attendance.model');
const Leave = require('./leave.model');

/**
 * Relationships (foreign keys):
 *   employees.manager_id  -> employees.id   (reporting manager)
 *   attendance.employee_id -> employees.id
 *   leaves.employee_id     -> employees.id
 *   leaves.reviewed_by     -> employees.id  (who approved / rejected)
 */
Employee.belongsTo(Employee, { as: 'manager', foreignKey: 'managerId', onDelete: 'SET NULL' });
Employee.hasMany(Employee, { as: 'reports', foreignKey: 'managerId' });

Employee.hasMany(Attendance, { as: 'attendance', foreignKey: 'employeeId', onDelete: 'CASCADE' });
Attendance.belongsTo(Employee, { as: 'employee', foreignKey: 'employeeId' });

Employee.hasMany(Leave, { as: 'leaves', foreignKey: 'employeeId', onDelete: 'CASCADE' });
Leave.belongsTo(Employee, { as: 'employee', foreignKey: 'employeeId' });
Leave.belongsTo(Employee, { as: 'reviewer', foreignKey: 'reviewedBy', onDelete: 'SET NULL' });

module.exports = { sequelize, Employee, Attendance, Leave };
