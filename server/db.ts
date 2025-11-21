import { randomUUID } from 'crypto';
import Database from 'better-sqlite3';
import { 
  type User, type InsertUser, 
  type Note, type InsertNote, 
  type NoteWithUploader,
  type Rating, type InsertRating,
  type Comment, type InsertComment,
  type Bookmark, type InsertBookmark, 
  type Collection, type InsertCollection,
  type NoteWithDetails, type CommentWithUser, 
  type RatingWithUser,
  type UserProfile, type CollectionWithNotes,
  type UserLogin, type InsertUserLogin,
  type UserSession, type InsertUserSession,
  users, notes, ratings, comments, bookmarks, follows, collections, collectionNotes,
  userLogins, userSessions
} from "@shared/schema";
import { NoteWithCloudinary } from "@shared/types";

// Initialize SQLite database
const db = new Database('quill.db', { verbose: console.log });

db.pragma('foreign_keys = ON');

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS user_logins (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    login_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
    ip_address TEXT,
    user_agent TEXT,
    device_id TEXT,
    success INTEGER DEFAULT 1,
    failure_reason TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
    expires_at INTEGER NOT NULL,
    last_activity_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
    ip_address TEXT,
    user_agent TEXT,
    device_id TEXT,
    is_active INTEGER DEFAULT 1,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    avatar TEXT,
    bio TEXT,
    university TEXT,
    major TEXT,
    year TEXT,
    reputation INTEGER DEFAULT 0,
    total_uploads INTEGER DEFAULT 0,
    total_downloads INTEGER DEFAULT 0,
    last_login_at INTEGER,
    created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
  );

  CREATE TABLE IF NOT EXISTS notes (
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
    uploader_id TEXT NOT NULL,
    downloads INTEGER DEFAULT 0,
    views INTEGER DEFAULT 0,
    rating REAL DEFAULT 0,
    rating_count INTEGER DEFAULT 0,
    is_featured INTEGER DEFAULT 0,
    is_public INTEGER DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000),
    FOREIGN KEY(uploader_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(note_id) REFERENCES notes(id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(note_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS ratings (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    rating INTEGER NOT NULL,
    review TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(note_id) REFERENCES notes(id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    UNIQUE(note_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    content TEXT NOT NULL,
    parent_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(note_id) REFERENCES notes(id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(parent_id) REFERENCES comments(id)
  );
`);


export class SQLiteStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as (Omit<User, 'createdAt' | 'lastLoginAt'> & { created_at: number; last_login_at: number | null }) | undefined;
    if (!result) return undefined;
    return {
      ...result,
      createdAt: result.created_at,
      lastLoginAt: result.last_login_at
    };
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as (Omit<User, 'createdAt' | 'lastLoginAt'> & { created_at: number; last_login_at: number | null }) | undefined;
    if (!result) return undefined;
    return {
      ...result,
      createdAt: result.created_at,
      lastLoginAt: result.last_login_at
    };
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as (Omit<User, 'createdAt' | 'lastLoginAt'> & { created_at: number; last_login_at: number | null }) | undefined;
    if (!result) return undefined;
    return {
      ...result,
      createdAt: result.created_at,
      lastLoginAt: result.last_login_at
    };
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      id,
      username: insertUser.username,
      email: insertUser.email,
      password: insertUser.password,
      avatar: insertUser.avatar ?? null,
      bio: insertUser.bio ?? null,
      university: insertUser.university ?? null,
      major: insertUser.major ?? null,
      year: insertUser.year ?? null,
      reputation: 0,
      totalUploads: 0,
      totalDownloads: 0,
      createdAt: Date.now(),
      lastLoginAt: null,
    };

    db.prepare(`
      INSERT INTO users (
        id, username, email, password, avatar, bio, 
        university, major, year, reputation, 
        total_uploads, total_downloads
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user.id, user.username, user.email, user.password,
      user.avatar, user.bio, user.university, user.major,
      user.year, user.reputation, user.totalUploads,
      user.totalDownloads
    );

    return user;
  }

  async updateUserProfile(id: string, updates: Partial<User>): Promise<User> {
    const setClauses: string[] = [];
    const values: any[] = [];
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        setClauses.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (setClauses.length > 0) {
      values.push(id);
      db.prepare(`
        UPDATE users 
        SET ${setClauses.join(', ')} 
        WHERE id = ?
      `).run(...values);
    }

    return this.getUser(id) as Promise<User>;
  }

  async getNote(id: string): Promise<NoteWithCloudinary | undefined> {
    const result = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as (Note & { cloudinary_url: string | null }) | undefined;
    if (!result) return undefined;
    return {
      ...result,
      cloudinaryUrl: result.cloudinary_url
    };
  }

  async getNoteWithUploader(id: string): Promise<NoteWithUploader | undefined> {
    const note = await this.getNote(id);
    if (!note) return undefined;

    const uploader = await this.getUser(note.uploaderId);
    return {
      ...note,
      uploader: uploader ? {
        id: uploader.id,
        username: uploader.username,
        avatar: uploader.avatar ?? undefined,
        reputation: uploader.reputation
      } : {
        id: note.uploaderId,
        username: 'Unknown',
        avatar: undefined,
        reputation: 0
      }
    };
  }

  async getAllNotes(): Promise<NoteWithUploader[]> {
    const notes = db.prepare('SELECT *, cloudinary_url FROM notes ORDER BY created_at DESC').all() as (Note & { cloudinary_url: string | null })[];
    const results: NoteWithUploader[] = [];

    for (const note of notes) {
      const uploader = await this.getUser(note.uploaderId);
      const cloudinaryUrl = db.prepare('SELECT cloudinary_url FROM notes WHERE id = ?').get(note.id) as { cloudinary_url: string | undefined } | undefined;
      results.push({
        ...note,
        cloudinaryUrl: cloudinaryUrl?.cloudinary_url ?? null,
        uploader: uploader ? {
          id: uploader.id,
          username: uploader.username,
          avatar: uploader.avatar ?? undefined,
          reputation: uploader.reputation
        } : {
          id: note.uploaderId,
          username: 'Unknown',
          avatar: undefined,
          reputation: 0
        }
      });
    }

    return results;
  }

  async createNote(insertNote: InsertNote): Promise<NoteWithCloudinary> {
    const id = randomUUID();
    const note: NoteWithCloudinary = {
      id,
      title: insertNote.title,
      description: insertNote.description ?? null,
      subject: insertNote.subject,
      tags: insertNote.tags ?? null,
      course: insertNote.course ?? null,
      professor: insertNote.professor ?? null,
      semester: insertNote.semester ?? null,
      fileType: insertNote.fileType,
      fileName: insertNote.fileName,
      fileSize: insertNote.fileSize,
      filePath: insertNote.filePath,
      thumbnailPath: insertNote.thumbnailPath ?? null,
      uploaderId: insertNote.uploaderId,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      isFeatured: 0,
      isPublic: insertNote.isPublic ?? 1,
      createdAt: Date.now(),
      cloudinaryUrl: null
    };

    db.prepare(`
      INSERT INTO notes (
        id, title, description, subject, tags, course,
        professor, semester, file_type, file_name,
        file_size, file_path, cloudinary_url, thumbnail_path,
        uploader_id, downloads, views, rating,
        rating_count, is_featured, is_public
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `).run(
      note.id, note.title, note.description, note.subject,
      JSON.stringify(note.tags), note.course, note.professor,
      note.semester, note.fileType, note.fileName,
      note.fileSize, note.filePath, note.cloudinaryUrl,
      note.thumbnailPath, note.uploaderId, note.downloads,
      note.views, note.rating, note.ratingCount,
      note.isFeatured ? 1 : 0, note.isPublic ? 1 : 0
    );

    return note;
  }

  async getNotesByUser(userId: string): Promise<NoteWithUploader[]> {
    const notes = db.prepare('SELECT * FROM notes WHERE uploader_id = ? ORDER BY created_at DESC').all(userId) as (Note & { cloudinary_url: string | null })[];
    const uploader = await this.getUser(userId);

    return notes.map((note) => ({
      id: note.id,
      title: note.title,
      description: note.description,
      subject: note.subject,
      tags: note.tags,
      course: note.course,
      professor: note.professor,
      semester: note.semester,
      fileType: note.fileType,
      fileName: note.fileName,
      fileSize: note.fileSize,
      filePath: note.filePath,
      thumbnailPath: note.thumbnailPath,
      uploaderId: note.uploaderId,
      downloads: note.downloads,
      views: note.views,
      rating: note.rating,
      ratingCount: note.ratingCount,
      isFeatured: note.isFeatured,
      isPublic: note.isPublic,
      createdAt: note.createdAt,
      cloudinaryUrl: note.cloudinary_url,
      uploader: uploader ? {
        id: uploader.id,
        username: uploader.username,
        avatar: uploader.avatar ?? undefined,
        reputation: uploader.reputation
      } : {
        id: userId,
        username: 'Unknown',
        avatar: undefined,
        reputation: 0
      }
    }));
  }

  async incrementDownloads(id: string): Promise<void> {
    db.prepare('UPDATE notes SET downloads = downloads + 1 WHERE id = ?').run(id);
  }

  async incrementViews(id: string): Promise<void> {
    db.prepare('UPDATE notes SET views = views + 1 WHERE id = ?').run(id);
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const id = randomUUID();
    const bookmark: Bookmark = {
      id,
      noteId: insertBookmark.noteId,
      userId: insertBookmark.userId,
      createdAt: Date.now(),
    };

    db.prepare(`
      INSERT INTO bookmarks (id, note_id, user_id)
      VALUES (?, ?, ?)
    `).run(bookmark.id, bookmark.noteId, bookmark.userId);

    return bookmark;
  }

  async removeBookmark(noteId: string, userId: string): Promise<void> {
    db.prepare('DELETE FROM bookmarks WHERE note_id = ? AND user_id = ?').run(noteId, userId);
  }

  async getUserBookmarks(userId: string): Promise<NoteWithUploader[]> {
    const bookmarkedNotes = db.prepare(`
      SELECT notes.* FROM notes
      INNER JOIN bookmarks ON notes.id = bookmarks.note_id
      WHERE bookmarks.user_id = ?
      ORDER BY bookmarks.created_at DESC
    `).all(userId) as Note[];

    return Promise.all(bookmarkedNotes.map(async (note) => {
      const uploader = await this.getUser(note.uploaderId);
      const cloudinaryUrl = db.prepare('SELECT cloudinary_url FROM notes WHERE id = ?').get(note.id) as { cloudinary_url: string | undefined } | undefined;
      return {
        ...note,
        cloudinaryUrl: cloudinaryUrl?.cloudinary_url ?? null,
        uploader: uploader ? {
          id: uploader.id,
          username: uploader.username,
          avatar: uploader.avatar ?? undefined,
          reputation: uploader.reputation
        } : {
          id: note.uploaderId,
          username: 'Unknown',
          avatar: undefined,
          reputation: 0
        }
      };
    }));
  }

  async isBookmarked(noteId: string, userId: string): Promise<boolean> {
    const result = db.prepare('SELECT 1 FROM bookmarks WHERE note_id = ? AND user_id = ?').get(noteId, userId);
    return !!result;
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const id = randomUUID();
    const rating: Rating = {
      id,
      noteId: insertRating.noteId,
      userId: insertRating.userId,
      rating: insertRating.rating,
      review: insertRating.review ?? null,
      createdAt: Date.now(),
    };

    db.prepare(`
      INSERT INTO ratings (id, note_id, user_id, rating, review)
      VALUES (?, ?, ?, ?, ?)
    `).run(rating.id, rating.noteId, rating.userId, rating.rating, rating.review);

    // Update note's average rating
    const noteRatings = db.prepare('SELECT rating FROM ratings WHERE note_id = ?').all(rating.noteId) as { rating: number }[];
    const avgRating = noteRatings.reduce((sum, r) => sum + r.rating, 0) / noteRatings.length;

    db.prepare(`
      UPDATE notes 
      SET rating = ?, rating_count = ?
      WHERE id = ?
    `).run(avgRating.toFixed(1), noteRatings.length, rating.noteId);

    return rating;
  }

  async getUserRating(noteId: string, userId: string): Promise<Rating | undefined> {
    return db.prepare('SELECT * FROM ratings WHERE note_id = ? AND user_id = ?').get(noteId, userId) as Rating | undefined;
  }

  async getNoteRatings(noteId: string): Promise<RatingWithUser[]> {
    const ratings = db.prepare('SELECT * FROM ratings WHERE note_id = ? ORDER BY created_at DESC').all(noteId) as Rating[];
    return Promise.all(ratings.map(async (rating) => {
      const user = await this.getUser(rating.userId);
      return {
        ...rating,
        user: {
          id: rating.userId,
          username: user?.username ?? 'Unknown',
          avatar: user?.avatar ?? undefined
        }
      };
    }));
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = {
      id,
      noteId: insertComment.noteId,
      userId: insertComment.userId,
      content: insertComment.content,
      parentId: insertComment.parentId ?? null,
      createdAt: Date.now(),
    };

    db.prepare(`
      INSERT INTO comments (id, note_id, user_id, content, parent_id)
      VALUES (?, ?, ?, ?, ?)
    `).run(comment.id, comment.noteId, comment.userId, comment.content, comment.parentId);

    return comment;
  }

  async getNoteComments(noteId: string): Promise<CommentWithUser[]> {
    const comments = db.prepare('SELECT * FROM comments WHERE note_id = ? ORDER BY created_at DESC').all(noteId) as Comment[];
    
    return Promise.all(comments.map(async (comment) => {
      const user = await this.getUser(comment.userId);
      return {
        ...comment,
        user: {
          id: comment.userId,
          username: user?.username ?? 'Unknown',
          avatar: user?.avatar ?? undefined
        }
      };
    }));
  }
}

export const storage = new SQLiteStorage();