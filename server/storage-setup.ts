import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { join } from "path";
import path from 'path';
import fs from 'fs';

// Ensure data directory exists
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize SQLite database with proper configuration
const dbPath = path.join(dataDir, 'notes.db');
const sqlite = new Database(dbPath, {
  verbose: console.log,
  fileMustExist: false,
});

// Enable WAL mode for better concurrency and performance
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('synchronous = NORMAL');
sqlite.pragma('foreign_keys = ON');

// Export configured database instance
export const db = drizzle(sqlite, { logger: true });

// Create tables if they don't exist
sqlite.exec(`CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  avatar TEXT,
  bio TEXT,
  university TEXT,
  major TEXT,
  year TEXT,
  reputation INTEGER NOT NULL DEFAULT 0,
  total_uploads INTEGER NOT NULL DEFAULT 0,
  total_downloads INTEGER NOT NULL DEFAULT 0,
  last_login_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
)`);

sqlite.exec(`CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT NOT NULL,
  tags TEXT,
  course TEXT,
  professor TEXT,
  semester TEXT,
  file_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  cloudinary_url TEXT,
  thumbnail_path TEXT,
  uploader_id TEXT NOT NULL REFERENCES users(id),
  downloads INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  rating REAL NOT NULL DEFAULT 0,
  rating_count INTEGER NOT NULL DEFAULT 0,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
)`);

sqlite.exec(`CREATE TABLE IF NOT EXISTS ratings (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL REFERENCES notes(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL,
  review TEXT,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
)`);

sqlite.exec(`CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL REFERENCES notes(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  parent_id TEXT REFERENCES comments(id),
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
)`);

sqlite.exec(`CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL REFERENCES notes(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  UNIQUE(note_id, user_id)
)`);

// Create indexes for better performance
sqlite.exec(`
  CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_notes_uploader_id ON notes(uploader_id);
  CREATE INDEX IF NOT EXISTS idx_notes_subject ON notes(subject);
  CREATE INDEX IF NOT EXISTS idx_notes_rating ON notes(rating DESC);
  CREATE INDEX IF NOT EXISTS idx_notes_downloads ON notes(downloads DESC);
  CREATE INDEX IF NOT EXISTS idx_notes_views ON notes(views DESC);
  CREATE INDEX IF NOT EXISTS idx_notes_featured ON notes(is_featured);
  CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
  CREATE INDEX IF NOT EXISTS idx_bookmarks_note_id ON bookmarks(note_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_note_id ON ratings(note_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings(user_id);
  CREATE INDEX IF NOT EXISTS idx_comments_note_id ON comments(note_id);
  CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
  CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
`);

// Create upload directories
const uploadsDir = path.join(process.cwd(), 'uploads');
const tempDir = path.join(process.cwd(), 'temp');

[uploadsDir, tempDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o755 });
  }
});

export { sqlite };