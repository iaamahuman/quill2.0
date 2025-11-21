-- SQLite schema for users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  avatar TEXT,
  bio TEXT,
  university TEXT,
  major TEXT,
  year TEXT,
  reputation INTEGER DEFAULT 0 NOT NULL,
  total_uploads INTEGER DEFAULT 0 NOT NULL,
  total_downloads INTEGER DEFAULT 0 NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);
