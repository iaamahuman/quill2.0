import { Store } from 'express-session';
import Database from 'better-sqlite3';
import { randomUUID } from 'crypto';

interface SessionData {
  id: string;
  sess: string;
  expire: number;
}

export class SQLiteStore extends Store {
  private db: Database.Database;

  constructor() {
    super();
    this.db = new Database('sessions.db');
    this.setupTable();
  }

  private setupTable() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expire INTEGER
      );
      CREATE INDEX IF NOT EXISTS sessions_expire ON sessions(expire);
    `);
  }

  get(sid: string, callback: (err: any, session?: any) => void): void {
    try {
      const row = this.db.prepare('SELECT sess, expire FROM sessions WHERE id = ?').get(sid) as SessionData | undefined;
      if (!row) {
        return callback(null);
      }

      if (row.expire && row.expire < Date.now()) {
        this.destroy(sid, () => {});
        return callback(null);
      }

      const sess = JSON.parse(row.sess);
      callback(null, sess);
    } catch (err) {
      callback(err);
    }
  }

  set(sid: string, session: any, callback?: (err?: any) => void): void {
    try {
      const maxAge = session.cookie?.maxAge || 86400000;
      const expire = Date.now() + maxAge;
      const sess = JSON.stringify(session);

      this.db.prepare(`
        INSERT OR REPLACE INTO sessions (id, sess, expire)
        VALUES (?, ?, ?)
      `).run(sid, sess, expire);

      if (callback) callback();
    } catch (err) {
      if (callback) callback(err);
    }
  }

  destroy(sid: string, callback?: (err?: any) => void): void {
    try {
      this.db.prepare('DELETE FROM sessions WHERE id = ?').run(sid);
      if (callback) callback();
    } catch (err) {
      if (callback) callback(err);
    }
  }

  // Optional: clean up expired sessions
  clear(callback?: (err?: any) => void): void {
    try {
      this.db.prepare('DELETE FROM sessions WHERE expire < ?').run(Date.now());
      if (callback) callback();
    } catch (err) {
      if (callback) callback(err);
    }
  }

  // Optional: get the count of all sessions
  length(callback: (err: any, length: number) => void): void {
    try {
      const result = this.db.prepare('SELECT COUNT(*) as count FROM sessions').get() as { count: number };
      callback(null, result.count);
    } catch (err) {
      callback(err, 0);
    }
  }

  // Clean up expired sessions every hour
  startCleanup() {
    setInterval(() => {
      this.clear();
    }, 3600000);
  }
}