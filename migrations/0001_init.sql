-- 0001_init.sql — Skema Awal datein (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  google_sub TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id),
  theme TEXT NOT NULL,
  title TEXT NOT NULL,
  config_json TEXT NOT NULL CHECK (json_valid(config_json)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS responses (
  id TEXT PRIMARY KEY,
  invite_id TEXT NOT NULL REFERENCES invites(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  owner_id TEXT NOT NULL REFERENCES users(id),
  respondent_name TEXT,
  answers_json TEXT NOT NULL CHECK (json_valid(answers_json)),
  submitted_at TEXT NOT NULL
);

-- Indeks wajib untuk isolasi multi-user & hemat D1 rows read
CREATE INDEX IF NOT EXISTS idx_invites_owner_id
  ON invites (owner_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_responses_invite_id
  ON responses (invite_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_responses_owner_id
  ON responses (owner_id, submitted_at DESC);
