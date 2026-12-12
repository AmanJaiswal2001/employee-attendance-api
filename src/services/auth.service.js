const jwt = require('jsonwebtoken');
const config = require('../config');
const { Employee } = require('../models');
const ApiError = require('../utils/ApiError');

const signToken = (employee) =>
  jwt.sign({ id: employee.id, role: employee.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

const login = async (email, password) => {
  const employee = await Employee.scope('withPassword').findOne({
    where: { email: email.trim().toLowerCase() },
  });

  // Same message for "no such email" and "wrong password" so attackers can't discover emails.
  if (!employee || !(await employee.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!employee.isActive) {
    throw ApiError.forbidden('Your account is deactivated. Contact the administrator.');
  }

  return { token: signToken(employee), tokenType: 'Bearer', expiresIn: config.jwt.expiresIn, employee };
};

const changePassword = async (userId, currentPassword, newPassword) => {
  const employee = await Employee.scope('withPassword').findByPk(userId);
  if (!(await employee.comparePassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }
  employee.password = newPassword; // hashed by the beforeSave hook
  await employee.save();
};

module.exports = { login, changePassword, signToken };
