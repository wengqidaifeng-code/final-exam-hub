-- Migration 0004: Private Study Groups & Mistake Card / Pack Sharing
-- Pure invite-only private rooms (no public directory), incremental polling via auto-increment message IDs.

CREATE TABLE IF NOT EXISTS study_rooms (
  id TEXT PRIMARY KEY,
  invite_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  subject_id TEXT NOT NULL DEFAULT '',
  passcode_hash TEXT NOT NULL DEFAULT '',
  passcode_salt TEXT NOT NULL DEFAULT '',
  max_members INTEGER NOT NULL DEFAULT 50,
  owner_member_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_study_rooms_invite
  ON study_rooms(invite_code);

CREATE TABLE IF NOT EXISTS room_members (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  member_token_hash TEXT NOT NULL,
  nickname TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member',
  profile_tag TEXT NOT NULL DEFAULT '',
  joined_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_room_members_token
  ON room_members(room_id, member_token_hash);

CREATE INDEX IF NOT EXISTS idx_room_members_room_seen
  ON room_members(room_id, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS room_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'member',
  msg_type TEXT NOT NULL DEFAULT 'text',
  body TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '',
  reply_to_id INTEGER,
  reply_preview TEXT NOT NULL DEFAULT '',
  pinned INTEGER NOT NULL DEFAULT 0,
  reactions_json TEXT NOT NULL DEFAULT '{}',
  deleted INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_room_messages_room_id
  ON room_messages(room_id, id ASC);

CREATE INDEX IF NOT EXISTS idx_room_messages_room_pinned
  ON room_messages(room_id, pinned, id DESC);
