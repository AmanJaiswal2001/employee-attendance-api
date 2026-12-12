# Database Structure

MySQL 8, accessed through the Sequelize ORM. Three tables. The SQL version is in [database/schema.sql](../database/schema.sql).

## ER diagram

```mermaid
erDiagram
    EMPLOYEES ||--o{ EMPLOYEES : "manages (manager_id)"
    EMPLOYEES ||--o{ ATTENDANCE : "has"
    EMPLOYEES ||--o{ LEAVES : "applies"
    EMPLOYEES ||--o{ LEAVES : "reviews (reviewed_by)"

    EMPLOYEES {
        int id PK
        varchar employee_code UK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password "bcrypt hash"
        varchar phone
        varchar department
        varchar designation
        enum role "admin | manager | employee"
        int manager_id FK
        date date_of_joining
        bool is_active
    }
    ATTENDANCE {
        int id PK
        int employee_id FK
        date date "UK with employee_id"
        datetime check_in
        datetime check_out
        decimal work_hours
        enum status "present | half_day | short_day"
        varchar notes
    }
    LEAVES {
        int id PK
        int employee_id FK
        enum leave_type "casual | sick | earned | unpaid"
        date start_date
        date end_date
        int total_days
        varchar reason
        enum status "pending | approved | rejected | cancelled"
        int reviewed_by FK
        datetime reviewed_at
        varchar review_comment
    }
```

Every table also has `created_at` and `updated_at`.

## Tables

### `employees`
An employee is also a login user. `role` decides permissions. `manager_id` points to the employee's reporting manager (a row in the same table).

| Column | Type | Notes |
|---|---|---|
| id | INT UNSIGNED PK | auto increment |
| employee_code | VARCHAR(20) UNIQUE | auto-generated `EMP0001`… if not provided |
| first_name, last_name | VARCHAR(50) | |
| email | VARCHAR(100) UNIQUE | stored lower-case, used for login |
| password | VARCHAR(255) | bcrypt hash, never returned by the API |
| phone, department, designation | VARCHAR | optional |
| role | ENUM | `admin`, `manager`, `employee` |
| manager_id | INT UNSIGNED FK → employees.id | `ON DELETE SET NULL` |
| date_of_joining | DATE | optional |
| is_active | TINYINT(1) | `DELETE /employees/:id` sets this to 0 (soft delete) |

### `attendance`
One row per employee per working day.

| Column | Type | Notes |
|---|---|---|
| employee_id | FK → employees.id | |
| date | DATE | the day in the company timezone (`APP_TIMEZONE`) |
| check_in / check_out | DATETIME (UTC) | check_out is NULL until the employee checks out |
| work_hours | DECIMAL(5,2) | calculated on check-out |
| status | ENUM | ≥ 8 h `present`, ≥ 4 h `half_day`, otherwise `short_day` |

**UNIQUE (employee_id, date)** makes a second check-in on the same day impossible, even with parallel requests.

### `leaves`

| Column | Type | Notes |
|---|---|---|
| employee_id | FK → employees.id | who applied |
| leave_type | ENUM | `casual` (12/yr), `sick` (10/yr), `earned` (15/yr), `unpaid` (no limit) |
| start_date / end_date | DATE | inclusive |
| total_days | INT | working days only (Mon–Fri) |
| status | ENUM | `pending` → `approved` / `rejected` (by manager/admin) or `cancelled` (by employee) |
| reviewed_by | FK → employees.id | who approved/rejected |
| reviewed_at, review_comment | | comment is required when rejecting |

Indexes on `(employee_id, status)` and `(start_date, end_date)` speed up the balance and overlap checks.

## Design decisions

- **Single `employees` table for users and employees.** Every user of this system is an employee, so a separate `users` table would only add a 1-to-1 join.
- **Leave balance is calculated, not stored.** It is summed from approved and pending leaves for the year, so it can never drift from the real data. Pending days are reserved so many requests at once cannot exceed the allowance.
- **Soft delete for employees** keeps attendance and leave history for reports.
- **Timestamps in UTC, attendance `date` in company timezone**, so a check-in at 00:30 IST belongs to the correct day.
