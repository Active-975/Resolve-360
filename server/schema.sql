CREATE DATABASE IF NOT EXISTS resolve360
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE resolve360;

CREATE TABLE IF NOT EXISTS users (
  user_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  username VARCHAR(80) NOT NULL,
  gender VARCHAR(30) NOT NULL DEFAULT '',
  role VARCHAR(20) NOT NULL DEFAULT '',
  hostel VARCHAR(120) NOT NULL DEFAULT '',
  authority_code VARCHAR(40) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS complaints (
  complaint_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  student_id INT NULL,
  assigned_authority_user_id INT NULL,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(32) NOT NULL,
  subcategory VARCHAR(64) NOT NULL DEFAULT '',
  priority VARCHAR(20) NOT NULL DEFAULT 'Medium',
  location VARCHAR(255) NULL,
  description TEXT NOT NULL,
  anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(32) NOT NULL DEFAULT 'Pending',
  assigned_role VARCHAR(20) NOT NULL DEFAULT 'Admin',
  assigned_department VARCHAR(32) NULL,
  assigned_at DATETIME NULL,
  escalation_level INT UNSIGNED NOT NULL DEFAULT 0,
  sla_hours SMALLINT UNSIGNED NOT NULL DEFAULT 24,
  due_at DATETIME NULL,
  admin_note TEXT NULL,
  admin_attention BOOLEAN NOT NULL DEFAULT FALSE,
  escalated_at DATETIME NULL,
  escalation_reason VARCHAR(255) NULL,
  needs_confirmation BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at DATETIME NULL,
  confirmed_at DATETIME NULL,
  reopened_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  resolved_by_email VARCHAR(254) NULL,
  upvotes JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaints_student FOREIGN KEY (student_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_complaints_authority FOREIGN KEY (assigned_authority_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_complaints_status (status),
  INDEX idx_complaints_student (student_id),
  INDEX idx_complaints_authority (assigned_authority_user_id),
  INDEX idx_complaints_created (created_at),
  INDEX idx_complaints_student_created (student_id, created_at),
  INDEX idx_complaints_authority_created (assigned_authority_user_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sla_settings (
  category VARCHAR(80) PRIMARY KEY,
  hours SMALLINT UNSIGNED NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_sla_hours CHECK (hours BETWEEN 1 AND 720)
) ENGINE=InnoDB;

INSERT INTO sla_settings(category, hours) VALUES
  ('Electricity', 24), ('Water', 48), ('Cleanliness', 24), ('Hostel', 24),
  ('Mess', 12), ('Infrastructure', 48), ('Other', 48)
ON DUPLICATE KEY UPDATE hours = VALUES(hours);
