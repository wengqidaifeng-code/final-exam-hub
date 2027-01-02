-- Migration 0009: Presence Analytics v2 (60-day daily user & per-subject/module tables + Admin Sessions)
-- Eliminates cross-day overwrite data loss, last-page winner-takes-all subject skew,
-- and campus shared-NAT admin lockout while bounding D1 storage & write costs.

CREATE TABLE IF NOT EXISTS presence_daily_users (
  day_key TEXT NOT NULL,
  client_id TEXT NOT NULL,
  first_seen_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  active_ms INTEGER NOT NULL DEFAULT 0,
  sessions INTEGER NOT NULL DEFAULT 1,
  is_new_user INTEGER NOT NULL DEFAULT 0,
  last_subject_id TEXT NOT NULL DEFAULT '',
  last_page TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (day_key, client_id)
);

CREATE INDEX IF NOT EXISTS idx_pdu_day_updated
  ON presence_daily_users(day_key, updated_at DESC);

CREATE TABLE IF NOT EXISTS presence_daily_subjects (
  day_key TEXT NOT NULL,
  subject_id TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '',
  client_id TEXT NOT NULL,
  active_ms INTEGER NOT NULL DEFAULT 0,
  visit_count INTEGER NOT NULL DEFAULT 1,
  last_seen_at INTEGER NOT NULL,
  PRIMARY KEY (day_key, subject_id, page, client_id)
);

CREATE INDEX IF NOT EXISTS idx_pds_day_subject
  ON presence_daily_subjects(day_key, subject_id);

CREATE INDEX IF NOT EXISTS idx_pds_day_page
  ON presence_daily_subjects(day_key, page);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  ip_hint TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires
  ON admin_sessions(expires_at);
