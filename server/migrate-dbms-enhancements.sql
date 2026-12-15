USE resolve360;

-- Run once on an existing installation after taking a backup.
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

-- Seed the best available starting point for preexisting records; earlier transitions
-- cannot be reconstructed from the current-state complaints table.
INSERT INTO complaint_events (complaint_id, event_type, new_status, created_at)
SELECT c.complaint_id, 'legacy_snapshot', c.status, c.created_at
FROM complaints c
WHERE NOT EXISTS (
  SELECT 1 FROM complaint_events e WHERE e.complaint_id = c.complaint_id
);

-- These views are safe to recreate when this migration is rerun.
CREATE OR REPLACE VIEW v_complaint_dashboard AS
SELECT category, status, COUNT(*) AS complaint_count,
       SUM(CASE WHEN due_at IS NOT NULL AND due_at < CURRENT_TIMESTAMP
                     AND status IN ('Pending', 'In Progress', 'Reopened') THEN 1 ELSE 0 END) AS overdue_count,
       SUM(CASE WHEN status IN ('Resolved', 'Awaiting Confirmation', 'Closed') THEN 1 ELSE 0 END) AS resolved_count
FROM complaints GROUP BY category, status;

CREATE OR REPLACE VIEW v_authority_workload AS
SELECT u.user_id AS authority_user_id, u.authority_code, u.name AS authority_name,
       COUNT(c.complaint_id) AS active_complaints,
       SUM(CASE WHEN c.due_at < CURRENT_TIMESTAMP THEN 1 ELSE 0 END) AS overdue_complaints
FROM users u
LEFT JOIN complaints c ON c.assigned_authority_user_id = u.user_id
  AND c.assigned_role = 'Authority'
  AND c.status IN ('Pending', 'In Progress', 'Reopened')
WHERE LOWER(u.role) = 'authority'
GROUP BY u.user_id, u.authority_code, u.name;

CREATE OR REPLACE VIEW v_complaint_work_queue AS
SELECT c.complaint_id, c.title, c.category, c.subcategory, c.priority,
       c.status, c.assigned_role, c.assigned_department,
       c.assigned_authority_user_id, a.name AS authority_name, c.anonymous,
       c.created_at, c.due_at, c.escalation_level,
       (c.due_at IS NOT NULL AND c.due_at < CURRENT_TIMESTAMP
        AND c.status IN ('Pending', 'In Progress', 'Reopened')) AS is_overdue
FROM complaints c LEFT JOIN users a ON a.user_id = c.assigned_authority_user_id;
