const { body, param, query } = require('express-validator');
const { Leave } = require('../models');

const idParam = [param('id').isInt({ min: 1 }).withMessage('id must be a positive integer').toInt()];

const apply = [
  body('leaveType').isIn(Leave.LEAVE_TYPES).withMessage(`leaveType must be one of: ${Leave.LEAVE_TYPES.join(', ')}`),
  body('startDate').isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('startDate must be YYYY-MM-DD'),
  body('endDate')
    .isDate({ format: 'YYYY-MM-DD', strictMode: true })
    .withMessage('endDate must be YYYY-MM-DD')
    .custom((end, { req }) => end >= req.body.startDate)
    .withMessage('endDate must be on or after startDate'),
  body('reason').isString().trim().isLength({ min: 5, max: 500 }).withMessage('reason must be 5-500 characters'),
];

const review = [
  ...idParam,
  body('status').isIn(['approved', 'rejected']).withMessage('status must be "approved" or "rejected"'),
  body('comment').optional().isString().trim().isLength({ max: 255 }),
  body('comment')
    .if(body('status').equals('rejected'))
    .notEmpty()
    .withMessage('A comment is required when rejecting a leave'),
];

const filters = [
  query('status').optional().isIn(Leave.LEAVE_STATUSES),
  query('leaveType').optional().isIn(Leave.LEAVE_TYPES),
  query('from').optional().isDate({ format: 'YYYY-MM-DD', strictMode: true }),
  query('to').optional().isDate({ format: 'YYYY-MM-DD', strictMode: true }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const list = [...filters, query('employeeId').optional().isInt({ min: 1 }).toInt()];

const balance = [query('year').optional().isInt({ min: 2000, max: 2100 }).toInt()];

module.exports = { apply, review, myList: filters, list, idParam, balance };
