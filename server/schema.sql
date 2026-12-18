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
  owner_user_id INT NULL,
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
  CONSTRAINT fk_complaints_owner FOREIGN KEY (owner_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT fk_complaints_authority FOREIGN KEY (assigned_authority_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_complaints_status (status),
  INDEX idx_complaints_student (student_id),
  INDEX idx_complaints_authority (assigned_authority_user_id),
  INDEX idx_complaints_created (created_at),
  INDEX idx_complaints_student_created (student_id, created_at),
  INDEX idx_complaints_owner_created (owner_user_id, created_at),
  INDEX idx_complaints_authority_created (assigned_authority_user_id, created_at),
  INDEX idx_complaints_queue (status, assigned_role, due_at),
  INDEX idx_complaints_category_status_created (category, status, created_at)
) ENGINE=InnoDB;

-- Student feedback is private to the complaint owner and is available after resolution.
CREATE TABLE IF NOT EXISTS complaint_feedback (
  feedback_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  student_id INT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment VARCHAR(2000) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_complaint_feedback_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uq_complaint_feedback_complaint UNIQUE (complaint_id),
  CONSTRAINT fk_complaint_feedback_complaint FOREIGN KEY (complaint_id)
    REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  CONSTRAINT fk_complaint_feedback_student FOREIGN KEY (student_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_complaint_feedback_student (student_id, created_at)
) ENGINE=InnoDB;

-- Append-only workflow audit trail. Complaint row remains the current snapshot.
CREATE TABLE IF NOT EXISTS complaint_events (
  event_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  actor_user_id INT NULL,
  event_type VARCHAR(32) NOT NULL,
  old_status VARCHAR(32) NULL,
  new_status VARCHAR(32) NULL,
  note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_complaint_events_complaint FOREIGN KEY (complaint_id)
    REFERENCES complaints(complaint_id) ON DELETE CASCADE,
  CONSTRAINT fk_complaint_events_actor FOREIGN KEY (actor_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  INDEX idx_complaint_events_timeline (complaint_id, created_at),
  INDEX idx_complaint_events_actor (actor_user_id, created_at)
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

-- Read models for common dashboard and queue queries.
CREATE OR REPLACE VIEW v_complaint_dashboard AS
SELECT category,
       status,
       COUNT(*) AS complaint_count,
       SUM(CASE WHEN due_at IS NOT NULL AND due_at < CURRENT_TIMESTAMP
                     AND status IN ('Pending', 'In Progress', 'Reopened')
                THEN 1 ELSE 0 END) AS overdue_count,
       SUM(CASE WHEN status IN ('Resolved', 'Awaiting Confirmation', 'Closed')
                THEN 1 ELSE 0 END) AS resolved_count
FROM complaints
GROUP BY category, status;

CREATE OR REPLACE VIEW v_authority_workload AS
SELECT u.user_id AS authority_user_id,
       u.authority_code,
       u.name AS authority_name,
       COUNT(c.complaint_id) AS active_complaints,
       SUM(CASE WHEN c.due_at < CURRENT_TIMESTAMP THEN 1 ELSE 0 END) AS overdue_complaints
FROM users u
LEFT JOIN complaints c
  ON c.assigned_authority_user_id = u.user_id
 AND c.assigned_role = 'Authority'
 AND c.status IN ('Pending', 'In Progress', 'Reopened')
WHERE LOWER(u.role) = 'authority'
GROUP BY u.user_id, u.authority_code, u.name;

CREATE OR REPLACE VIEW v_complaint_work_queue AS
SELECT c.complaint_id, c.title, c.category, c.subcategory, c.priority,
       c.status, c.assigned_role, c.assigned_department,
       c.assigned_authority_user_id, a.name AS authority_name,
       c.anonymous, c.created_at, c.due_at, c.escalation_level,
       (c.due_at IS NOT NULL AND c.due_at < CURRENT_TIMESTAMP
        AND c.status IN ('Pending', 'In Progress', 'Reopened')) AS is_overdue
FROM complaints c
LEFT JOIN users a ON a.user_id = c.assigned_authority_user_id;
