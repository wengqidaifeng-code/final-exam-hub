-- Migration 0007: Group PK Rooms, Cloud Co-Study Focus Desk & Group Image Sharing

CREATE TABLE IF NOT EXISTS room_pk_sessions (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  creator_member_id TEXT NOT NULL,
  creator_name TEXT NOT NULL,
  title TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  question_ids_json TEXT NOT NULL,
  duration_sec INTEGER NOT NULL DEFAULT 300,
  status TEXT NOT NULL DEFAULT 'active',
  started_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  message_id INTEGER
);

CREATE INDEX IF NOT EXISTS idx_room_pk_room_started
  ON room_pk_sessions(room_id, started_at DESC);

CREATE TABLE IF NOT EXISTS room_pk_submissions (
  id TEXT PRIMARY KEY,
  pk_id TEXT NOT NULL,
  room_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  correct_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  elapsed_sec INTEGER NOT NULL DEFAULT 0,
  results_json TEXT NOT NULL DEFAULT '{}',
  submitted_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_room_pk_sub_unique
  ON room_pk_submissions(pk_id, member_id);

CREATE INDEX IF NOT EXISTS idx_room_pk_sub_rank
  ON room_pk_submissions(pk_id, score DESC, elapsed_sec ASC);

CREATE TABLE IF NOT EXISTS room_focus_sessions (
  room_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  nickname TEXT NOT NULL,
  subject_id TEXT NOT NULL DEFAULT '',
  subject_name TEXT NOT NULL DEFAULT '自主复习',
  duration_min INTEGER NOT NULL DEFAULT 25,
  started_at INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  PRIMARY KEY (room_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_room_focus_room_ends
  ON room_focus_sessions(room_id, ends_at DESC);

CREATE TABLE IF NOT EXISTS room_images (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  content_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_room_images_room
  ON room_images(room_id, created_at DESC);
