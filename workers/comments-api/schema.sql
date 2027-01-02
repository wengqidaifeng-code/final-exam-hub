CREATE TABLE IF NOT EXISTS course_comments (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  question_id TEXT NOT NULL DEFAULT '',
  question_label TEXT NOT NULL DEFAULT '',
  parent_id TEXT,
  reply_to TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL,
  tag TEXT NOT NULL DEFAULT '经验分享',
  body TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  delete_token TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'approved',
  pinned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  client_id TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_comments_subject_created
  ON course_comments(subject_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_subject_question_created
  ON course_comments(subject_id, question_id, created_at DESC);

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
  ('show_public_online', 'true', '2026-12-27T00:00:00.000Z'),
  ('show_study_beacon', 'true', '2026-12-30T00:00:00.000Z'),
  ('daily_pool_target_min', '6000', '2026-12-30T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS active_presence (
  client_id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '',
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  day_key TEXT NOT NULL,
  session_started_at INTEGER NOT NULL DEFAULT 0,
  today_active_ms INTEGER NOT NULL DEFAULT 0,
  today_sessions INTEGER NOT NULL DEFAULT 1,
  is_online INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_presence_last_seen
  ON active_presence(last_seen);

CREATE INDEX IF NOT EXISTS idx_presence_day_key
  ON active_presence(day_key);

CREATE TABLE IF NOT EXISTS presence_daily_stats (
  day_key TEXT PRIMARY KEY,
  peak_online INTEGER NOT NULL DEFAULT 0,
  peak_at INTEGER NOT NULL DEFAULT 0,
  dau INTEGER NOT NULL DEFAULT 0,
  total_active_ms INTEGER NOT NULL DEFAULT 0,
  total_sessions INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS wiki_submissions (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '匿名同学',
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  review_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reviewed_at TEXT NOT NULL DEFAULT '',
  client_id TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_wiki_sub_status_created
  ON wiki_submissions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wiki_client_id
  ON wiki_submissions(client_id);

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
  reviewed_at TEXT NOT NULL DEFAULT '',
  client_id TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_reports_status_created
  ON question_reports(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_subject
  ON question_reports(subject_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reports_client_id
  ON question_reports(client_id);

CREATE TABLE IF NOT EXISTS sync_vaults (
  vault_hash TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  byte_size INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  owner_user_id TEXT NOT NULL DEFAULT '',
  migrated_to_user_id TEXT NOT NULL DEFAULT '',
  migrated_to_nickname TEXT NOT NULL DEFAULT ''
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

CREATE TABLE IF NOT EXISTS study_profiles (
  client_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT '',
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

CREATE INDEX IF NOT EXISTS idx_study_profiles_user
  ON study_profiles(user_id);

CREATE TABLE IF NOT EXISTS daily_study_leaderboard (
  day_key TEXT NOT NULL,
  client_id TEXT NOT NULL,
  effective_sec INTEGER NOT NULL DEFAULT 0,
  answered_count INTEGER NOT NULL DEFAULT 0,
  conquered_count INTEGER NOT NULL DEFAULT 0,
  active_subject_id TEXT NOT NULL DEFAULT '',
  subject_sec_json TEXT NOT NULL DEFAULT '{}',
  intervals_json TEXT NOT NULL DEFAULT '[]',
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

CREATE INDEX IF NOT EXISTS idx_comments_client_id
  ON course_comments(client_id);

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
