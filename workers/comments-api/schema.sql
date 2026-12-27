CREATE TABLE IF NOT EXISTS course_comments (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  parent_id TEXT,
  reply_to TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT '经验分享',
  body TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  delete_token TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comments_subject_created
  ON course_comments(subject_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_parent
  ON course_comments(parent_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);
