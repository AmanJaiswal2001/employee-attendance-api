const { body, query } = require('express-validator');
const { Attendance } = require('../models');

const notes = [body('notes').optional().isString().trim().isLength({ max: 255 }).withMessage('notes max 255 characters')];

const dateRange = [
  query('from').optional().isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('from must be YYYY-MM-DD'),
  query('to')
    .optional()
    .isDate({ format: 'YYYY-MM-DD', strictMode: true })
    .withMessage('to must be YYYY-MM-DD')
    .custom((to, { req }) => !req.query.from || to >= req.query.from)
    .withMessage('to must be on or after from'),
  query('status').optional().isIn(Attendance.STATUSES),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const list = [...dateRange, query('employeeId').optional().isInt({ min: 1 }).toInt()];

module.exports = { notes, myList: dateRange, list };
