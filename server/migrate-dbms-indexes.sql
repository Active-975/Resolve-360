USE resolve360;

-- Run once after migrate-existing.sql when upgrading an existing database.
-- Add the indexes below only if they are not already present (check SHOW INDEX FROM complaints).
ALTER TABLE complaints
  ADD INDEX idx_complaints_queue (status, assigned_role, due_at),
  ADD INDEX idx_complaints_category_status_created (category, status, created_at);

