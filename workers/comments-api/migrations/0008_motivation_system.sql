-- Migration 0008: Study Motivation System
-- Daily verified study beacon & leaderboard, compliant nickname/anon profiles,
-- per-subject leaders, site-wide collective energy pool, ambient cheers,
-- contributor honor attribution, and nickname moderation reports.

CREATE TABLE IF NOT EXISTS study_profiles (
  client_id TEXT PRIMARY KEY,
  display_mode TEXT NOT NULL DEFAULT 'anon',
  anon_alias TEXT NOT NULL DEFAULT '',
  nickname TEXT NOT NULL DEFAULT '',
  motto_id TEXT NOT NULL DEFAULT '',
  equipped_title TEXT NOT NULL DEFAULT '',
  equipped_skin TEXT NOT NULL DEFAULT '',
  nickname_changed_day TEXT NOT NULL DEFAULT '',
  nickname_changes_today INTEGER NOT NULL DEFAULT 0,
  nickname_banned INTEGER NOT NULL DEFAULT 0,
  crown_count INTEGER NOT NULL DEFAULT 0,
  crown_total_sec INTEGER NOT NULL DEFAULT 0,
  cheers_sent INTEGER NOT NULL DEFAULT 0,
  cheers_received INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS daily_study_leaderboard (
  day_key TEXT NOT NULL,
  client_id TEXT NOT NULL,
  effective_sec INTEGER NOT NULL DEFAULT 0,
  answered_count INTEGER NOT NULL DEFAULT 0,
  conquered_count INTEGER NOT NULL DEFAULT 0,
  active_subject_id TEXT NOT NULL DEFAULT '',
  subject_sec_json TEXT NOT NULL DEFAULT '{}',
  last_study_at INTEGER NOT NULL DEFAULT 0,
  continuous_no_answer_sec INTEGER NOT NULL DEFAULT 0,
  suspicious_flags INTEGER NOT NULL DEFAULT 0,
  hidden_from_board INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day_key, client_id)
);

CREATE INDEX IF NOT EXISTS idx_daily_lb_rank
  ON daily_study_leaderboard(day_key, hidden_from_board, effective_sec DESC, updated_at ASC);

CREATE TABLE IF NOT EXISTS nickname_reports (
  id TEXT PRIMARY KEY,
  target_client_id TEXT NOT NULL,
  reported_nickname TEXT NOT NULL,
  reason TEXT NOT NULL DEFAULT '违规昵称',
  reporter_client_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL,
  reviewed_at TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_nick_reports_status
  ON nickname_reports(status, created_at DESC);

ALTER TABLE course_comments ADD COLUMN client_id TEXT NOT NULL DEFAULT '';
ALTER TABLE wiki_submissions ADD COLUMN client_id TEXT NOT NULL DEFAULT '';
ALTER TABLE question_reports ADD COLUMN client_id TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_comments_client_id ON course_comments(client_id);
CREATE INDEX IF NOT EXISTS idx_wiki_client_id ON wiki_submissions(client_id);
CREATE INDEX IF NOT EXISTS idx_reports_client_id ON question_reports(client_id);

INSERT OR IGNORE INTO site_settings (key, value, updated_at)
VALUES
  ('show_study_beacon', 'true', '2026-12-30T00:00:00.000Z'),
  ('daily_pool_target_min', '6000', '2026-12-30T00:00:00.000Z');
