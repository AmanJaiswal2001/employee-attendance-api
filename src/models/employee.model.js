const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');

const ROLES = ['admin', 'manager', 'employee'];

/**
 * An employee is also a user of the system (logs in with email + password).
 * role decides what they can do; manager_id links an employee to their reporting manager.
 */
const Employee = sequelize.define(
  'Employee',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    employeeCode: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    firstName: { type: DataTypes.STRING(50), allowNull: false },
    lastName: { type: DataTypes.STRING(50), allowNull: false },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      set(value) {
        this.setDataValue('email', String(value).trim().toLowerCase());
      },
    },
    password: { type: DataTypes.STRING(255), allowNull: false },
    phone: { type: DataTypes.STRING(15), allowNull: true },
    department: { type: DataTypes.STRING(50), allowNull: true },
    designation: { type: DataTypes.STRING(50), allowNull: true },
    role: { type: DataTypes.ENUM(...ROLES), allowNull: false, defaultValue: 'employee' },
    managerId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    dateOfJoining: { type: DataTypes.DATEONLY, allowNull: true },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  },
  {
    tableName: 'employees',
    // Never return the password hash unless explicitly asked for with .scope('withPassword')
    defaultScope: { attributes: { exclude: ['password'] } },
    scopes: { withPassword: { attributes: { include: ['password'] } } },
    hooks: {
      beforeSave: async (employee) => {
        if (employee.changed('password')) {
          employee.password = await bcrypt.hash(employee.password, 10);
        }
      },
    },
  }
);

Employee.prototype.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

// Remove the hash from any JSON output, even if it was loaded.
Employee.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  delete values.password;
  return values;
};

Employee.ROLES = ROLES;

module.exports = Employee;
