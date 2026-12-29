-- Migration 0004: Presence session duration tracking, instant leave status & daily analytics

ALTER TABLE active_presence ADD COLUMN session_started_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE active_presence ADD COLUMN today_active_ms INTEGER NOT NULL DEFAULT 0;
ALTER TABLE active_presence ADD COLUMN today_sessions INTEGER NOT NULL DEFAULT 1;
ALTER TABLE active_presence ADD COLUMN is_online INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS presence_daily_stats (
  day_key TEXT PRIMARY KEY,
  peak_online INTEGER NOT NULL DEFAULT 0,
  peak_at INTEGER NOT NULL DEFAULT 0,
  dau INTEGER NOT NULL DEFAULT 0,
  total_active_ms INTEGER NOT NULL DEFAULT 0,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);
