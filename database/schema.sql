-- Employee Management & Attendance API: MySQL schema
-- Same structure that `npm run db:init` creates through Sequelize.
-- Manual use: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS employee_management
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE employee_management;

-- Employees (also the login users)
CREATE TABLE IF NOT EXISTS employees (
  id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  employee_code    VARCHAR(20)   NOT NULL,
  first_name       VARCHAR(50)   NOT NULL,
  last_name        VARCHAR(50)   NOT NULL,
  email            VARCHAR(100)  NOT NULL,
  password         VARCHAR(255)  NOT NULL COMMENT 'bcrypt hash',
  phone            VARCHAR(15)   NULL,
  department       VARCHAR(50)   NULL,
  designation      VARCHAR(50)   NULL,
  role             ENUM('admin','manager','employee') NOT NULL DEFAULT 'employee',
  manager_id       INT UNSIGNED  NULL COMMENT 'reporting manager',
  date_of_joining  DATE          NULL,
  is_active        TINYINT(1)    NOT NULL DEFAULT 1 COMMENT 'soft delete flag',
  created_at       DATETIME      NOT NULL,
  updated_at       DATETIME      NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_employees_code (employee_code),
  UNIQUE KEY uq_employees_email (email),
  KEY idx_employees_manager (manager_id),
  CONSTRAINT fk_employees_manager FOREIGN KEY (manager_id)
    REFERENCES employees (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Attendance: one row per employee per day
CREATE TABLE IF NOT EXISTS attendance (
  id           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  employee_id  INT UNSIGNED  NOT NULL,
  date         DATE          NOT NULL COMMENT 'work day in company timezone',
  check_in     DATETIME      NOT NULL,
  check_out    DATETIME      NULL,
  work_hours   DECIMAL(5,2)  NULL,
  status       ENUM('present','half_day','short_day') NULL COMMENT 'set on check-out',
  notes        VARCHAR(255)  NULL,
  created_at   DATETIME      NOT NULL,
  updated_at   DATETIME      NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_attendance_employee_date (employee_id, date),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id)
    REFERENCES employees (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Leave requests
CREATE TABLE IF NOT EXISTS leaves (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  employee_id     INT UNSIGNED  NOT NULL,
  leave_type      ENUM('casual','sick','earned','unpaid') NOT NULL,
  start_date      DATE          NOT NULL,
  end_date        DATE          NOT NULL,
  total_days      INT UNSIGNED  NOT NULL COMMENT 'working days, Mon-Fri',
  reason          VARCHAR(500)  NOT NULL,
  status          ENUM('pending','approved','rejected','cancelled') NOT NULL DEFAULT 'pending',
  reviewed_by     INT UNSIGNED  NULL,
  reviewed_at     DATETIME      NULL,
  review_comment  VARCHAR(255)  NULL,
  created_at      DATETIME      NOT NULL,
  updated_at      DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY idx_leaves_employee_status (employee_id, status),
  KEY idx_leaves_dates (start_date, end_date),
  KEY idx_leaves_reviewer (reviewed_by),
  CONSTRAINT fk_leaves_employee FOREIGN KEY (employee_id)
    REFERENCES employees (id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_leaves_reviewer FOREIGN KEY (reviewed_by)
    REFERENCES employees (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;
