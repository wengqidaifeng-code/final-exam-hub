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
  status TEXT NOT NULL DEFAULT 'approved',
  pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comments_subject_created
  ON course_comments(subject_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_status_created
  ON course_comments(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_parent
  ON course_comments(parent_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL
);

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

CREATE TABLE IF NOT EXISTS sync_vaults (
  vault_hash TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  byte_size INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sync_vaults_updated
  ON sync_vaults(updated_at);

CREATE TABLE IF NOT EXISTS sync_relays (
  code TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  remaining_uses INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_sync_relays_expires
  ON sync_relays(expires_at);
