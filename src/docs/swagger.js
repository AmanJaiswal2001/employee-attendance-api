/**
 * OpenAPI 3 specification served at /api-docs (Swagger UI) and /api-docs.json.
 */
const config = require('../config');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ 'application/json': { schema } });
const body = (schema, example) => ({ required: true, content: { 'application/json': { schema, example } } });
const ok = (description, schema) => ({
  description,
  content: json({
    type: 'object',
    properties: { success: { type: 'boolean', example: true }, message: { type: 'string' }, data: schema },
  }),
});
const paged = (description, item) => ({
  description,
  content: json({
    type: 'object',
    properties: {
      success: { type: 'boolean', example: true },
      message: { type: 'string' },
      data: { type: 'array', items: item },
      meta: ref('PaginationMeta'),
    },
  }),
});
const err = (description) => ({ description, content: json(ref('Error')) });
const errors = {
  400: err('Validation error / bad request'),
  401: err('Missing, invalid or expired token'),
  403: err('Not allowed for this role'),
  404: err('Not found'),
  409: err('Conflict (duplicate)'),
};
const pick = (...codes) => Object.fromEntries(codes.map((c) => [c, errors[c]]));
const q = (name, schema, description) => ({ in: 'query', name, schema, description });
const idPath = { in: 'path', name: 'id', required: true, schema: { type: 'integer', minimum: 1 } };
const pageParams = [q('page', { type: 'integer', default: 1 }), q('limit', { type: 'integer', default: 10, maximum: 100 })];
const date = { type: 'string', format: 'date', example: '2026-12-15' };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Employee Management & Attendance API',
    version: '1.0.0',
    description:
      'Backend for employee management, daily attendance (check-in / check-out) and leave approval.\n\n' +
      '**How to try it:** call `POST /api/auth/login` with a seeded user, copy `data.token`, click **Authorize** and paste it.\n\n' +
      'Seeded users: `admin@company.com / Admin@123`, `manager@company.com / Manager@123`, `employee@company.com / Employee@123`.\n\n' +
      '**Roles:** `admin` – full access · `manager` – own team + approve team leaves · `employee` – own data only.',
  },
  servers: [{ url: `http://localhost:${config.port}`, description: 'Local' }],
  tags: [
    { name: 'Auth', description: 'Login and profile' },
    { name: 'Employees', description: 'Employee management' },
    { name: 'Attendance', description: 'Check-in / check-out and reports' },
    { name: 'Leaves', description: 'Leave application and approval' },
  ],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'array',
            items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
          },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
      Employee: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 3 },
          employeeCode: { type: 'string', example: 'EMP0003' },
          firstName: { type: 'string', example: 'Priya' },
          lastName: { type: 'string', example: 'Verma' },
          email: { type: 'string', example: 'employee@company.com' },
          phone: { type: 'string', nullable: true, example: '9876543210' },
          department: { type: 'string', nullable: true, example: 'Engineering' },
          designation: { type: 'string', nullable: true, example: 'Software Engineer' },
          role: { type: 'string', enum: ['admin', 'manager', 'employee'] },
          managerId: { type: 'integer', nullable: true, example: 2 },
          dateOfJoining: { ...date, nullable: true },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EmployeeInput: {
        type: 'object',
        required: ['firstName', 'lastName', 'email', 'password'],
        properties: {
          employeeCode: { type: 'string', description: 'Auto-generated (EMP0001…) if omitted' },
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', description: 'Min 8 chars, upper + lower case + number' },
          phone: { type: 'string' },
          department: { type: 'string' },
          designation: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'manager', 'employee'], default: 'employee' },
          managerId: { type: 'integer', description: 'Must be a manager or admin' },
          dateOfJoining: date,
        },
      },
      EmployeeUpdate: {
        type: 'object',
        description: 'All fields optional. Password cannot be changed here.',
        properties: {
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
          department: { type: 'string' },
          designation: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'manager', 'employee'] },
          managerId: { type: 'integer', nullable: true },
          dateOfJoining: date,
          isActive: { type: 'boolean' },
        },
      },
      Attendance: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          employeeId: { type: 'integer' },
          date,
          checkIn: { type: 'string', format: 'date-time' },
          checkOut: { type: 'string', format: 'date-time', nullable: true },
          workHours: { type: 'string', nullable: true, example: '8.25' },
          status: { type: 'string', enum: ['present', 'half_day', 'short_day'], nullable: true },
          notes: { type: 'string', nullable: true },
        },
      },
      Leave: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          employeeId: { type: 'integer' },
          leaveType: { type: 'string', enum: ['casual', 'sick', 'earned', 'unpaid'] },
          startDate: date,
          endDate: date,
          totalDays: { type: 'integer', description: 'Working days (Mon–Fri)', example: 2 },
          reason: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled'] },
          reviewedBy: { type: 'integer', nullable: true },
          reviewedAt: { type: 'string', format: 'date-time', nullable: true },
          reviewComment: { type: 'string', nullable: true },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: { tags: ['Auth'], summary: 'Health check', security: [], responses: { 200: { description: 'API is up' } } },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and get a JWT',
        security: [],
        requestBody: body(
          {
            type: 'object',
            required: ['email', 'password'],
            properties: { email: { type: 'string' }, password: { type: 'string' } },
          },
          { email: 'admin@company.com', password: 'Admin@123' }
        ),
        responses: {
          200: ok('Token issued', {
            type: 'object',
            properties: {
              token: { type: 'string' },
              tokenType: { type: 'string', example: 'Bearer' },
              expiresIn: { type: 'string', example: '1d' },
              employee: ref('Employee'),
            },
          }),
          ...pick(400, 401, 403),
          429: err('Too many login attempts'),
        },
      },
    },
    '/api/auth/me': {
      get: { tags: ['Auth'], summary: 'Current user profile', responses: { 200: ok('Profile', ref('Employee')), ...pick(401) } },
    },
    '/api/auth/change-password': {
      patch: {
        tags: ['Auth'],
        summary: 'Change own password',
        requestBody: body(
          {
            type: 'object',
            required: ['currentPassword', 'newPassword'],
            properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string' } },
          },
          { currentPassword: 'Employee@123', newPassword: 'NewPass@123' }
        ),
        responses: { 200: ok('Password changed', { nullable: true }), ...pick(400, 401) },
      },
    },
    '/api/employees': {
      post: {
        tags: ['Employees'],
        summary: 'Create employee (admin)',
        requestBody: body(ref('EmployeeInput'), {
          firstName: 'Amit',
          lastName: 'Kumar',
          email: 'amit@company.com',
          password: 'Amit@1234',
          phone: '9876543210',
          department: 'Engineering',
          designation: 'Backend Developer',
          role: 'employee',
          managerId: 2,
          dateOfJoining: '2026-12-01',
        }),
        responses: { 201: ok('Created', ref('Employee')), ...pick(400, 401, 403, 409) },
      },
      get: {
        tags: ['Employees'],
        summary: 'List employees (admin: all, manager: own team)',
        parameters: [
          ...pageParams,
          q('search', { type: 'string' }, 'Name, email or employee code'),
          q('department', { type: 'string' }),
          q('role', { type: 'string', enum: ['admin', 'manager', 'employee'] }),
          q('isActive', { type: 'string', enum: ['true', 'false'] }),
        ],
        responses: { 200: paged('Employees', ref('Employee')), ...pick(400, 401, 403) },
      },
    },
    '/api/employees/{id}': {
      parameters: [idPath],
      get: {
        tags: ['Employees'],
        summary: 'Get employee (admin: any, manager: own team, employee: self)',
        responses: { 200: ok('Employee', ref('Employee')), ...pick(401, 403, 404) },
      },
      put: {
        tags: ['Employees'],
        summary: 'Update employee (admin)',
        requestBody: body(ref('EmployeeUpdate'), { designation: 'Senior Backend Developer', department: 'Engineering' }),
        responses: { 200: ok('Updated', ref('Employee')), ...pick(400, 401, 403, 404, 409) },
      },
      delete: {
        tags: ['Employees'],
        summary: 'Deactivate employee (admin, soft delete)',
        responses: { 200: ok('Deactivated', { nullable: true }), ...pick(400, 401, 403, 404) },
      },
    },
    '/api/attendance/check-in': {
      post: {
        tags: ['Attendance'],
        summary: 'Check in for today',
        requestBody: { content: json({ type: 'object', properties: { notes: { type: 'string' } } }) },
        responses: {
          201: ok('Checked in', ref('Attendance')),
          ...pick(401),
          400: err('On approved leave today'),
          409: err('Already checked in today'),
        },
      },
    },
    '/api/attendance/check-out': {
      post: {
        tags: ['Attendance'],
        summary: 'Check out for today (calculates work hours and status)',
        requestBody: { content: json({ type: 'object', properties: { notes: { type: 'string' } } }) },
        responses: {
          200: ok('Checked out', ref('Attendance')),
          ...pick(401),
          400: err('Not checked in today'),
          409: err('Already checked out today'),
        },
      },
    },
    '/api/attendance/today': {
      get: {
        tags: ['Attendance'],
        summary: "Own attendance for today (data is null if not checked in)",
        responses: { 200: ok("Today's record", ref('Attendance')), ...pick(401) },
      },
    },
    '/api/attendance/me': {
      get: {
        tags: ['Attendance'],
        summary: 'Own attendance history',
        parameters: [
          ...pageParams,
          q('from', { type: 'string', format: 'date' }),
          q('to', { type: 'string', format: 'date' }),
          q('status', { type: 'string', enum: ['present', 'half_day', 'short_day'] }),
        ],
        responses: { 200: paged('History', ref('Attendance')), ...pick(400, 401) },
      },
    },
    '/api/attendance': {
      get: {
        tags: ['Attendance'],
        summary: 'Attendance report (admin: all, manager: own team)',
        parameters: [
          ...pageParams,
          q('employeeId', { type: 'integer' }),
          q('from', { type: 'string', format: 'date' }),
          q('to', { type: 'string', format: 'date' }),
          q('status', { type: 'string', enum: ['present', 'half_day', 'short_day'] }),
        ],
        responses: { 200: paged('Records', ref('Attendance')), ...pick(400, 401, 403) },
      },
    },
    '/api/leaves': {
      post: {
        tags: ['Leaves'],
        summary: 'Apply for leave',
        description:
          'Rules: no past dates, no overlap with pending/approved leaves, enough balance (casual 12, sick 10, earned 15 per year; unpaid unlimited). Only Mon–Fri are counted.',
        requestBody: body(
          {
            type: 'object',
            required: ['leaveType', 'startDate', 'endDate', 'reason'],
            properties: {
              leaveType: { type: 'string', enum: ['casual', 'sick', 'earned', 'unpaid'] },
              startDate: date,
              endDate: date,
              reason: { type: 'string' },
            },
          },
          { leaveType: 'casual', startDate: '2026-12-21', endDate: '2026-12-22', reason: 'Family function' }
        ),
        responses: { 201: ok('Applied', ref('Leave')), ...pick(400, 401, 409) },
      },
      get: {
        tags: ['Leaves'],
        summary: 'All leave requests (admin: all, manager: own team)',
        parameters: [
          ...pageParams,
          q('status', { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled'] }),
          q('leaveType', { type: 'string', enum: ['casual', 'sick', 'earned', 'unpaid'] }),
          q('employeeId', { type: 'integer' }),
          q('from', { type: 'string', format: 'date' }),
          q('to', { type: 'string', format: 'date' }),
        ],
        responses: { 200: paged('Leaves', ref('Leave')), ...pick(400, 401, 403) },
      },
    },
    '/api/leaves/me': {
      get: {
        tags: ['Leaves'],
        summary: 'Own leave requests',
        parameters: [
          ...pageParams,
          q('status', { type: 'string', enum: ['pending', 'approved', 'rejected', 'cancelled'] }),
          q('leaveType', { type: 'string', enum: ['casual', 'sick', 'earned', 'unpaid'] }),
        ],
        responses: { 200: paged('Leaves', ref('Leave')), ...pick(400, 401) },
      },
    },
    '/api/leaves/balance': {
      get: {
        tags: ['Leaves'],
        summary: 'Own leave balance for a year',
        parameters: [q('year', { type: 'integer', example: 2026 })],
        responses: {
          200: ok('Balance', {
            type: 'object',
            example: {
              year: 2026,
              balance: {
                casual: { allowed: 12, used: 2, pending: 1, available: 9 },
                sick: { allowed: 10, used: 0, pending: 0, available: 10 },
                earned: { allowed: 15, used: 0, pending: 0, available: 15 },
                unpaid: { allowed: null, used: 0, pending: 0, available: null },
              },
            },
          }),
          ...pick(401),
        },
      },
    },
    '/api/leaves/{id}': {
      parameters: [idPath],
      get: {
        tags: ['Leaves'],
        summary: 'Get one leave (owner, their manager, or admin)',
        responses: { 200: ok('Leave', ref('Leave')), ...pick(401, 403, 404) },
      },
    },
    '/api/leaves/{id}/cancel': {
      parameters: [idPath],
      patch: {
        tags: ['Leaves'],
        summary: 'Cancel own leave (pending, or approved and not started)',
        responses: { 200: ok('Cancelled', ref('Leave')), ...pick(400, 401, 403, 404, 409) },
      },
    },
    '/api/leaves/{id}/review': {
      parameters: [idPath],
      patch: {
        tags: ['Leaves'],
        summary: 'Approve or reject a leave (manager: own team, admin: anyone)',
        requestBody: body(
          {
            type: 'object',
            required: ['status'],
            properties: {
              status: { type: 'string', enum: ['approved', 'rejected'] },
              comment: { type: 'string', description: 'Required when rejecting' },
            },
          },
          { status: 'approved', comment: 'Enjoy your leave' }
        ),
        responses: { 200: ok('Reviewed', ref('Leave')), ...pick(400, 401, 403, 404, 409) },
      },
    },
  },
};
