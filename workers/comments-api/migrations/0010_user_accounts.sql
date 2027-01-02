-- Migration 0010: User Accounts, Auto-Login Sessions, Old Passphrase Revision Migration & Multi-Device Interval Deduplication

CREATE TABLE IF NOT EXISTS user_accounts (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  nickname_norm TEXT NOT NULL UNIQUE,
  pwd_salt TEXT NOT NULL,
  pwd_hash TEXT NOT NULL,
  vault_hash TEXT NOT NULL UNIQUE,
  pwd_wrapped_key TEXT NOT NULL,
  recovery_wrapped_key TEXT NOT NULL,
  recovery_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  migrated_from_vault TEXT NOT NULL DEFAULT '',
  last_login_at INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_accounts_vault
  ON user_accounts(vault_hash);

CREATE INDEX IF NOT EXISTS idx_user_accounts_created
  ON user_accounts(created_at DESC);

CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  client_id TEXT NOT NULL DEFAULT '',
  device_label TEXT NOT NULL DEFAULT '',
  auto_login INTEGER NOT NULL DEFAULT 1,
  csrf_token TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_user
  ON user_sessions(user_id, last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires
  ON user_sessions(expires_at);

CREATE TABLE IF NOT EXISTS user_device_reset_codes (
  code TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  wrapped_key_for_code TEXT NOT NULL,
  created_by_session_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_device_reset_expires
  ON user_device_reset_codes(expires_at);

ALTER TABLE sync_vaults ADD COLUMN owner_user_id TEXT NOT NULL DEFAULT '';
ALTER TABLE sync_vaults ADD COLUMN migrated_to_user_id TEXT NOT NULL DEFAULT '';
ALTER TABLE sync_vaults ADD COLUMN migrated_to_nickname TEXT NOT NULL DEFAULT '';

ALTER TABLE study_profiles ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_study_profiles_user
  ON study_profiles(user_id);

ALTER TABLE daily_study_leaderboard ADD COLUMN intervals_json TEXT NOT NULL DEFAULT '[]';
