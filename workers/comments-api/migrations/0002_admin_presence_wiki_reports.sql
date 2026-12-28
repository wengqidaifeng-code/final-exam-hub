-- Migration 0002: Admin moderation, online presence, direct wiki submissions & question errata reports
-- Safe to run on existing databases created with initial schema.sql.

ALTER TABLE course_comments ADD COLUMN status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE course_comments ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_comments_status_created
  ON course_comments(status, created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO site_settings (key, value, updated_at)
VALUES
  ('comment_moderation_mode', 'post_review', '2026-12-27T00:00:00.000Z'),
  ('show_public_online', 'true', '2026-12-27T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS active_presence (
  client_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '',
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  day_key TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_presence_last_seen
  ON active_presence(last_seen);

CREATE INDEX IF NOT EXISTS idx_presence_day_key
  ON active_presence(day_key);

CREATE TABLE IF NOT EXISTS wiki_submissions (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '匿名同学',
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reviewed_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_wiki_sub_status_created
  ON wiki_submissions(status, created_at DESC);

CREATE TABLE IF NOT EXISTS wiki_overrides (
  subject_id TEXT PRIMARY KEY,
  wiki_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS question_reports (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_label TEXT NOT NULL DEFAULT '',
  question_snippet TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '答案有误',
  detail TEXT NOT NULL,
  reporter TEXT NOT NULL DEFAULT '匿名同学',
  status TEXT NOT NULL DEFAULT 'open',
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reviewed_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created
  ON question_reports(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_subject
  ON question_reports(subject_id, created_at DESC);
