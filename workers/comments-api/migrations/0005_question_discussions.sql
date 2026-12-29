-- 0005_question_discussions.sql
-- Add question-level discussion support to course_comments

ALTER TABLE course_comments ADD COLUMN question_id TEXT NOT NULL DEFAULT '';
ALTER TABLE course_comments ADD COLUMN question_label TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_comments_subject_question_created
  ON course_comments(subject_id, question_id, created_at DESC);
