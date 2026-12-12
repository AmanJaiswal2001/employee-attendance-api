const { body, param, query } = require('express-validator');
const { Employee } = require('../models');
const { strongPassword } = require('./auth.validator');

const idParam = [param('id').isInt({ min: 1 }).withMessage('id must be a positive integer').toInt()];

// Fields shared by create and update. On update every field is optional.
const employeeFields = (optional) => {
  const field = (name) => (optional ? body(name).optional() : body(name));
  return [
    field('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('firstName must be 2-50 characters'),
    field('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('lastName must be 1-50 characters'),
    field('email').trim().isEmail().withMessage('A valid email is required'),
    body('employeeCode')
      .optional()
      .trim()
      .matches(/^[A-Za-z0-9-]{2,20}$/)
      .withMessage('employeeCode must be 2-20 letters, digits or "-"'),
    body('phone')
      .optional({ values: 'null' })
      .matches(/^\+?[0-9]{10,14}$/)
      .withMessage('phone must be 10-14 digits, optionally starting with +'),
    body('department').optional({ values: 'null' }).trim().isLength({ max: 50 }),
    body('designation').optional({ values: 'null' }).trim().isLength({ max: 50 }),
    body('role').optional().isIn(Employee.ROLES).withMessage(`role must be one of: ${Employee.ROLES.join(', ')}`),
    body('managerId').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('managerId must be an integer').toInt(),
    body('dateOfJoining').optional({ values: 'null' }).isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('dateOfJoining must be YYYY-MM-DD'),
  ];
};

const create = [...employeeFields(false), strongPassword('password')];

const update = [
  ...idParam,
  ...employeeFields(true),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  body('password').not().exists().withMessage('Password cannot be changed here. Use /api/auth/change-password'),
];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('role').optional().isIn(Employee.ROLES),
  query('isActive').optional().isIn(['true', 'false']),
  query('search').optional().trim().isLength({ max: 50 }),
  query('department').optional().trim().isLength({ max: 50 }),
];

module.exports = { create, update, list, idParam };
