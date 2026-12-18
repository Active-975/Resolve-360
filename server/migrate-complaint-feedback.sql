USE resolve360;

-- Run once on an existing database after backing it up.
-- owner_user_id is private and keeps anonymous complaints available to their submitter.
ALTER TABLE complaints
  ADD COLUMN owner_user_id INT NULL AFTER student_id,
  ADD KEY idx_complaints_owner_created (owner_user_id, created_at),
  ADD CONSTRAINT fk_complaints_owner FOREIGN KEY (owner_user_id)
    REFERENCES users(user_id) ON DELETE SET NULL;

-- Existing non-anonymous complaint owners can be recovered from student_id.
-- Older anonymous complaints have no stored owner to backfill.
UPDATE complaints
SET owner_user_id = student_id
WHERE owner_user_id IS NULL AND student_id IS NOT NULL;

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
