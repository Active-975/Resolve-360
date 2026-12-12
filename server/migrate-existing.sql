USE resolve360;

-- Preserve existing user and complaint rows while extending the schema for the app.
ALTER TABLE complaints DROP FOREIGN KEY fk_complaint_student;

ALTER TABLE users
  MODIFY user_id INT NOT NULL AUTO_INCREMENT,
  ADD COLUMN username VARCHAR(80) NOT NULL DEFAULT '' AFTER email,
  ADD COLUMN gender VARCHAR(30) NOT NULL DEFAULT '' AFTER username,
  ADD COLUMN hostel VARCHAR(120) NOT NULL DEFAULT '' AFTER role,
  ADD COLUMN authority_code VARCHAR(40) NULL AFTER hostel,
  ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD UNIQUE KEY uq_users_authority_code (authority_code);

UPDATE users SET username = SUBSTRING_INDEX(email, '@', 1) WHERE username = '';
UPDATE users
SET authority_code = CONCAT('AUTH-', user_id)
WHERE LOWER(role) = 'authority' AND authority_code IS NULL;

ALTER TABLE complaints
  MODIFY student_id INT NULL,
  ADD COLUMN assigned_authority_user_id INT NULL AFTER student_id,
  ADD COLUMN title VARCHAR(160) NOT NULL DEFAULT '' AFTER complaint_id,
  ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT 'Medium' AFTER subcategory,
  ADD COLUMN location VARCHAR(255) NULL AFTER priority,
  ADD COLUMN anonymous BOOLEAN NOT NULL DEFAULT FALSE AFTER description,
  ADD COLUMN assigned_role VARCHAR(20) NOT NULL DEFAULT 'Admin' AFTER status,
  ADD COLUMN assigned_at DATETIME NULL,
  ADD COLUMN escalation_level INT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN sla_hours SMALLINT UNSIGNED NOT NULL DEFAULT 24,
  ADD COLUMN due_at DATETIME NULL,
  ADD COLUMN admin_note TEXT NULL,
  ADD COLUMN admin_attention BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN escalated_at DATETIME NULL,
  ADD COLUMN escalation_reason VARCHAR(255) NULL,
  ADD COLUMN needs_confirmation BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN resolved_at DATETIME NULL,
  ADD COLUMN confirmed_at DATETIME NULL,
  ADD COLUMN reopened_at DATETIME NULL,
  ADD COLUMN cancelled_at DATETIME NULL,
  ADD COLUMN resolved_by_email VARCHAR(254) NULL,
  ADD COLUMN upvotes JSON NULL,
  ADD COLUMN created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ADD KEY idx_complaints_authority (assigned_authority_user_id),
  ADD KEY idx_complaints_created (created_at),
  ADD CONSTRAINT fk_complaints_student FOREIGN KEY (student_id)
    REFERENCES users(user_id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_complaints_authority FOREIGN KEY (assigned_authority_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL;

UPDATE complaints SET title = subcategory WHERE title = '';
UPDATE complaints c
JOIN users a ON a.user_id = c.authority_id AND LOWER(a.role) = 'authority'
SET c.assigned_authority_user_id = a.user_id,
    c.assigned_role = 'Authority'
WHERE c.authority_id > 0;

INSERT INTO sla_settings(category, hours) VALUES
  ('Electricity', 24), ('Water', 48), ('Cleanliness', 24), ('Hostel', 24),
  ('Mess', 12), ('Infrastructure', 48), ('Other', 48)
ON DUPLICATE KEY UPDATE hours = VALUES(hours);
