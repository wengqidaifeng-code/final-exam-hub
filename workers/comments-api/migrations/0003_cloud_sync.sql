-- Migration 0003: Cloud Sync Vaults (long-term passphrase sync) & One-time Relay Codes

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
