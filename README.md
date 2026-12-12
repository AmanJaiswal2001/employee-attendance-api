# Employee Management & Attendance API

A REST API for managing employees, daily attendance (check-in / check-out) and leave requests with an approval flow.

**Stack:** Node.js · Express · MySQL · Sequelize ORM · JWT · express-validator · Swagger (OpenAPI 3)

## Features

- **Authentication:** login with email + password; passwords hashed with bcrypt; stateless JWT; login rate limit (10 failed attempts / 15 min).
- **Role-based authorization:**

  | Role | Can do |
  |---|---|
  | `admin` | Everything: manage employees, see all attendance, approve any leave |
  | `manager` | See own team (direct reports), their attendance and leaves; approve or reject team leaves |
  | `employee` | Own profile, own attendance, apply for and cancel own leaves |

- **Employees:** create, list (search, filters, pagination), view, update, soft delete. Employee codes (`EMP0001`) are auto-generated.
- **Attendance:** one check-in and one check-out per day (enforced by a unique DB index), work hours calculated automatically, status `present` / `half_day` / `short_day`, history with date filters, team and company reports. Check-in is blocked while on approved leave.
- **Leaves:** apply, view, cancel, approve or reject. The API checks:
  - no past dates and `endDate >= startDate`
  - only working days (Mon–Fri) count
  - no overlap with your other pending or approved leaves
  - enough yearly balance (casual 12, sick 10, earned 15, unpaid unlimited); pending days are reserved
  - managers review only their own team; nobody can review their own leave; a comment is required when rejecting
- **Validation and errors:** every input is validated; all errors use one JSON format; DB errors such as duplicates are mapped to proper HTTP codes.
- **Security:** helmet headers, 10 KB body limit, password hash never returned, only validated fields are saved (no mass assignment).

## Project structure

```
├── database/schema.sql        # MySQL schema (plain SQL)
├── docs/DATABASE.md           # Table design + ER diagram
├── postman/                   # Postman collection
└── src/
    ├── config/                # env config + Sequelize connection
    ├── models/                # Employee, Attendance, Leave + relations
    ├── validators/            # express-validator rules per module
    ├── middlewares/           # auth (JWT + roles), validate, error handler
    ├── services/              # business logic (rules, DB queries)
    ├── controllers/           # HTTP layer: read request -> call service -> send response
    ├── routes/                # URL -> middleware -> controller
    ├── docs/swagger.js        # OpenAPI spec
    ├── scripts/               # initDb.js, seed.js
    ├── utils/                 # ApiError, asyncHandler, response, date helpers
    ├── app.js                 # Express app setup
    └── server.js              # starts server after DB connects
```

A request flows like this: **route → authenticate → authorize(role) → validate → controller → service → model → MySQL**. Any error goes to the global error handler.

## Setup

**Requirements:** Node.js 18+ and MySQL 8, or MariaDB 10.4+ (the one bundled with XAMPP; leave `DB_PASSWORD` empty for its default root user).

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env        # Windows: copy .env.example .env
# then edit .env: set DB_PASSWORD and a long random JWT_SECRET

# 3. Create the database and tables
npm run db:init             # or: mysql -u root -p < database/schema.sql

# 4. Create demo users
npm run seed

# 5. Start
npm run dev                 # with auto-reload
# or
npm start
```

- API: http://localhost:5000/api
- Swagger UI: http://localhost:5000/api-docs

### Demo users (from `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@company.com | Admin@123 |
| Manager | manager@company.com | Manager@123 |
| Employee (reports to the manager) | employee@company.com | Employee@123 |

## Environment variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `APP_TIMEZONE` | Timezone that decides the attendance "day" | `Asia/Kolkata` |
| `DB_HOST`, `DB_PORT` | MySQL host and port | `localhost`, `3306` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | MySQL database and credentials | required |
| `JWT_SECRET` | Secret used to sign tokens | required |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin created by the seed script | see `.env.example` |

## API documentation

- **Swagger:** open `/api-docs`, call **POST /api/auth/login**, copy `data.token`, click **Authorize** and paste it.
- **Postman:** import `postman/Employee-Management-API.postman_collection.json`. Run the **Auth** folder first; the login requests save `adminToken`, `managerToken` and `employeeToken` automatically. Requests include tests for status codes.

### Endpoints

All endpoints except login and health need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Login, returns JWT |
| GET | `/api/auth/me` | Any | Own profile |
| PATCH | `/api/auth/change-password` | Any | Change own password |
| POST | `/api/employees` | Admin | Create employee |
| GET | `/api/employees` | Admin, Manager | List (`search`, `department`, `role`, `isActive`, `page`, `limit`) |
| GET | `/api/employees/:id` | Admin / own manager / self | Employee details |
| PUT | `/api/employees/:id` | Admin | Update employee |
| DELETE | `/api/employees/:id` | Admin | Deactivate (soft delete) |
| POST | `/api/attendance/check-in` | Any | Check in for today |
| POST | `/api/attendance/check-out` | Any | Check out for today |
| GET | `/api/attendance/today` | Any | Today's record |
| GET | `/api/attendance/me` | Any | Own history (`from`, `to`, `status`) |
| GET | `/api/attendance` | Admin, Manager | Report (`employeeId`, `from`, `to`, `status`) |
| POST | `/api/leaves` | Any | Apply for leave |
| GET | `/api/leaves/me` | Any | Own leaves |
| GET | `/api/leaves/balance` | Any | Own leave balance (`year`) |
| GET | `/api/leaves` | Admin, Manager | All / team leaves (`status`, `leaveType`, `employeeId`) |
| GET | `/api/leaves/:id` | Owner / their manager / admin | Leave details |
| PATCH | `/api/leaves/:id/cancel` | Owner | Cancel (pending, or approved and not started) |
| PATCH | `/api/leaves/:id/review` | Admin, Manager | Approve or reject |

### Response format

```json
// success
{ "success": true, "message": "Employees fetched", "data": [ ... ],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }

// error
{ "success": false, "message": "Validation failed",
  "errors": [ { "field": "email", "message": "A valid email is required" } ] }
```

| Status | When |
|---|---|
| 200 / 201 | Success / created |
| 400 | Validation failed or business rule broken |
| 401 | Missing, invalid or expired token; wrong credentials |
| 403 | Logged in but not allowed (role or ownership) |
| 404 | Record or route not found |
| 409 | Duplicate (email, second check-in, overlapping leave) |
| 429 | Too many failed login attempts |
| 500 | Unexpected server error (details hidden in production) |

## Database

See [docs/DATABASE.md](docs/DATABASE.md) for the ER diagram and table details, and [database/schema.sql](database/schema.sql) for the SQL.

## Possible improvements

- Refresh tokens and logout (token blacklist)
- Public holiday calendar for leave day counting
- Monthly attendance summary and export (CSV)
- Automated tests (Jest + Supertest) and Docker Compose for MySQL
- Database migrations (sequelize-cli) instead of `sync()`
