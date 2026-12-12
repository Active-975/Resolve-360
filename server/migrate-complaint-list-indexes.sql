-- Run once on an existing Resolve360 database after taking a backup.
-- These indexes support the student/Authority complaint filters and their
-- created_at DESC ordering in server/index.js.
USE resolve360;

ALTER TABLE complaints
  ADD INDEX idx_complaints_student_created (student_id, created_at),
  ADD INDEX idx_complaints_authority_created (assigned_authority_user_id, created_at);
