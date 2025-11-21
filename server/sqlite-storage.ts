import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { join } from "path";
import { randomUUID } from "crypto";
import { 
  users, notes, ratings, comments, bookmarks, likes, follows, collections, collectionNotes,
  userLogins, userSessions,
  type User, type InsertUser, type Note, type InsertNote, type NoteWithUploader,
  type Rating, type InsertRating, type Comment, type InsertComment,
  type Bookmark, type InsertBookmark, type Collection, type InsertCollection,
  type NoteWithDetails, type CommentWithUser, type RatingWithUser,
  type UserProfile, type CollectionWithNotes, type UserLogin, type InsertUserLogin,
  type UserSession, type InsertUserSession,
  type NoteWithCloudinary
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

// Initialize SQLite database
const sqlite = new Database("notes.db");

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
  CREATE INDEX IF NOT EXISTS idx_likes_user_id ON likes(user_id);
  CREATE INDEX IF NOT EXISTS idx_likes_note_id ON likes(note_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_note_id ON ratings(note_id);
  CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings(user_id);
  CREATE INDEX IF NOT EXISTS idx_comments_note_id ON comments(note_id);
  CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);
`);

export const db = drizzle(sqlite);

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

db.run(sql`
  CREATE TABLE IF NOT EXISTS user_logins (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    login_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    ip_address TEXT,
    user_agent TEXT,
    device_id TEXT,
    success INTEGER NOT NULL DEFAULT 1,
    failure_reason TEXT
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    token TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    expires_at INTEGER NOT NULL,
    last_activity_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    ip_address TEXT,
    user_agent TEXT,
    device_id TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
  )
`);

db.run(sql`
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
    uploader_id TEXT NOT NULL REFERENCES users(id),
    downloads INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    rating REAL NOT NULL DEFAULT 0,
    rating_count INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_public INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS ratings (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    rating INTEGER NOT NULL,
    review TEXT,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    content TEXT NOT NULL,
    parent_id TEXT REFERENCES comments(id),
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS bookmarks (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS likes (
    id TEXT PRIMARY KEY,
    note_id TEXT NOT NULL REFERENCES notes(id),
    user_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS follows (
    id TEXT PRIMARY KEY,
    follower_id TEXT NOT NULL REFERENCES users(id),
    following_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    UNIQUE(follower_id, following_id)
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    user_id TEXT NOT NULL REFERENCES users(id),
    is_public INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
  )
`);

db.run(sql`
  CREATE TABLE IF NOT EXISTS collection_notes (
    id TEXT PRIMARY KEY,
    collection_id TEXT NOT NULL REFERENCES collections(id),
    note_id TEXT NOT NULL REFERENCES notes(id),
    added_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
    UNIQUE(collection_id, note_id)
  )
`);

class SQLiteStorage {
  async createUserLogin(insertUserLogin: InsertUserLogin): Promise<UserLogin> {
    const userLogin = {
      id: randomUUID(),
      ...insertUserLogin,
      loginAt: Date.now(),
      ipAddress: insertUserLogin.ipAddress || null,
      userAgent: insertUserLogin.userAgent || null,
      deviceId: insertUserLogin.deviceId || null,
      success: insertUserLogin.success ?? 1,
      failureReason: insertUserLogin.failureReason || null,
    };
    await db.insert(userLogins).values(userLogin);
    return userLogin;
  }

  async createUserSession(insertUserSession: InsertUserSession): Promise<UserSession> {
    const userSession = {
      id: randomUUID(),
      ...insertUserSession,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      ipAddress: insertUserSession.ipAddress || null,
      userAgent: insertUserSession.userAgent || null,
      deviceId: insertUserSession.deviceId || null,
      isActive: insertUserSession.isActive ?? 1,
    };
    await db.insert(userSessions).values(userSession);
    return userSession;
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user = {
      id: randomUUID(),
      ...insertUser,
      avatar: insertUser.avatar || null,
      bio: insertUser.bio || null,
      university: insertUser.university || null, 
      major: insertUser.major || null,
      year: insertUser.year || null,
      reputation: 0,
      totalUploads: 0, 
      totalDownloads: 0,
      lastLoginAt: null,
      createdAt: Date.now(),
    };
    await db.insert(users).values(user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    await db.update(users).set(updates).where(eq(users.id, id));
    const user = await this.getUser(id);
    if (!user) throw new Error("User not found after update");
    return user;
  }

  async getUserProfile(id: string): Promise<UserProfile | undefined> {
    const user = await this.getUser(id);
    if (!user) return undefined;

    const [followersCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.followingId, id));

    const [followingCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.followerId, id));

    const [notesCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notes)
      .where(eq(notes.uploaderId, id));

    const activeSessions = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, id), eq(userSessions.isActive, 1)));

    return {
      ...user,
      followersCount: followersCount?.count || 0,
      followingCount: followingCount?.count || 0,
      notesCount: notesCount?.count || 0,
      lastLogin: user.lastLoginAt ? new Date(user.lastLoginAt) : undefined,
      activeSessions: activeSessions.length,
    };
  }

  async getNote(id: string): Promise<Note | undefined> {
    const result = await db.select().from(notes).where(eq(notes.id, id)).limit(1);
    return result[0];
  }

  async getNoteWithUploader(id: string): Promise<NoteWithUploader | undefined> {
    const result = await db
      .select({
        ...notes,
        uploaderId: notes.uploaderId,
        username: users.username,
        avatar: users.avatar,
        reputation: users.reputation,
      })
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.id, id))
      .limit(1);

    if (!result[0]) return undefined;

    const { username, avatar, reputation, ...noteData } = result[0];
    return {
      ...noteData,
      uploader: {
        id: noteData.uploaderId,
        username: username ?? 'Unknown',
        avatar: avatar ?? undefined,
        reputation: reputation ?? 0,
      },
    };
  }

  async getAllNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select({
        ...notes,
        uploaderId: notes.uploaderId,
        username: users.username,
        avatar: users.avatar,
        reputation: users.reputation,
        likesCount: sql<number>`(SELECT COUNT(*) FROM likes WHERE likes.note_id = ${notes.id})`,
      })
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt));

    return results.map(result => {
      const { username, avatar, reputation, ...noteData } = result;
      return {
        ...noteData,
        uploader: {
          id: noteData.uploaderId,
          username: username ?? 'Unknown',
          avatar: avatar ?? undefined,
          reputation: reputation ?? 0,
        },
      };
    });
  }

  async getNotesByUser(userId: string): Promise<NoteWithUploader[]> {
    const results = await db
      .select({
        id: notes.id,
        createdAt: notes.createdAt,
        description: notes.description,
        title: notes.title,
        subject: notes.subject,
        tags: notes.tags,
        course: notes.course,
        professor: notes.professor,
        semester: notes.semester,
        fileType: notes.fileType,
        fileName: notes.fileName,
        fileSize: notes.fileSize,
        filePath: notes.filePath,
        cloudinaryUrl: notes.cloudinaryUrl,
        thumbnailPath: notes.thumbnailPath,
        uploaderId: notes.uploaderId,
        downloads: notes.downloads,
        views: notes.views,
        rating: notes.rating,
        ratingCount: notes.ratingCount,
        isFeatured: notes.isFeatured,
        isPublic: notes.isPublic,
        likesCount: sql<number>`(SELECT COUNT(*) FROM likes WHERE likes.note_id = ${notes.id})`,
        uploader: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.uploaderId, userId))
      .orderBy(desc(notes.createdAt));

    return results.map(result => {
      const { uploader: uploaderJson, ...noteData } = result;
      const uploader = uploaderJson 
        ? JSON.parse(uploaderJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
        : {
            id: noteData.uploaderId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          };

      return { ...noteData, uploader };
    });
  }

  async getFeaturedNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select({
        id: notes.id,
        createdAt: notes.createdAt,
        description: notes.description,
        title: notes.title,
        subject: notes.subject,
        tags: notes.tags,
        course: notes.course,
        professor: notes.professor,
        semester: notes.semester,
        fileType: notes.fileType,
        fileName: notes.fileName,
        fileSize: notes.fileSize,
        filePath: notes.filePath,
        cloudinaryUrl: notes.cloudinaryUrl,
        thumbnailPath: notes.thumbnailPath,
        uploaderId: notes.uploaderId,
        downloads: notes.downloads,
        views: notes.views,
        rating: notes.rating,
        ratingCount: notes.ratingCount,
        isFeatured: notes.isFeatured,
        isPublic: notes.isPublic,
        likesCount: sql<number>`(SELECT COUNT(*) FROM likes WHERE likes.note_id = ${notes.id})`,
        uploader: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.isFeatured, 1))
      .orderBy(desc(notes.createdAt));

    return results.map(result => {
      const { uploader: uploaderJson, ...noteData } = result;
      const uploader = uploaderJson 
        ? JSON.parse(uploaderJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
        : {
            id: noteData.uploaderId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          };

      return { ...noteData, uploader };
    });
  }

  async getRecentNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select({
        id: notes.id,
        createdAt: notes.createdAt,
        description: notes.description,
        title: notes.title,
        subject: notes.subject,
        tags: notes.tags,
        course: notes.course,
        professor: notes.professor,
        semester: notes.semester,
        fileType: notes.fileType,
        fileName: notes.fileName,
        fileSize: notes.fileSize,
        filePath: notes.filePath,
        cloudinaryUrl: notes.cloudinaryUrl,
        thumbnailPath: notes.thumbnailPath,
        uploaderId: notes.uploaderId,
        likesCount: sql<number>`(SELECT COUNT(*) FROM likes WHERE likes.note_id = ${notes.id})`,
        downloads: notes.downloads,
        views: notes.views,
        rating: notes.rating,
        ratingCount: notes.ratingCount,
        isFeatured: notes.isFeatured,
        isPublic: notes.isPublic,
        uploader: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt))
      .limit(20);

    return results.map(result => {
      const { uploader: uploaderJson, ...noteData } = result;
      const uploader = uploaderJson 
        ? JSON.parse(uploaderJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
        : {
            id: noteData.uploaderId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          };

      return { ...noteData, uploader };
    });
  }

  async createNote(insertNote: InsertNote): Promise<Note> {
    const note = {
      id: randomUUID(),
      ...insertNote,
      description: insertNote.description || null,
      tags: insertNote.tags || null,
      course: insertNote.course || null,
      professor: insertNote.professor || null,
      semester: insertNote.semester || null,
      cloudinaryUrl: insertNote.cloudinaryUrl || null,
      thumbnailPath: insertNote.thumbnailPath || null,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      isFeatured: 0,
      isPublic: insertNote.isPublic ?? 1,
      createdAt: Date.now(),
    };
    await db.insert(notes).values(note);
    return note;
  }

  async incrementDownloads(id: string): Promise<void> {
    await db
      .update(notes)
      .set({ downloads: sql`downloads + 1` })
      .where(eq(notes.id, id));
  }

  async incrementViews(id: string): Promise<void> {
    await db
      .update(notes)
      .set({ views: sql`views + 1` })
      .where(eq(notes.id, id));
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const rating = {
      id: randomUUID(),
      ...insertRating,
      review: insertRating.review || null,
      createdAt: Date.now(),
    };

    await db.transaction(async (tx) => {
      // Insert the rating
      await tx.insert(ratings).values(rating);

      // Update note's average rating and rating count
      const noteRatings = await tx
        .select({ rating: ratings.rating })
        .from(ratings)
        .where(eq(ratings.noteId, insertRating.noteId));

      const totalRating = noteRatings.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = parseFloat((totalRating / noteRatings.length).toFixed(1));

      await tx
        .update(notes)
        .set({
          rating: avgRating,
          ratingCount: noteRatings.length,
        })
        .where(eq(notes.id, insertRating.noteId));
    });

    return rating;
  }

  async getUserRating(noteId: string, userId: string): Promise<Rating | undefined> {
    const result = await db
      .select()
      .from(ratings)
      .where(and(eq(ratings.noteId, noteId), eq(ratings.userId, userId)))
      .limit(1);
    return result[0];
  }

  async getNoteRatings(noteId: string): Promise<RatingWithUser[]> {
    const results = await db
      .select({
        id: ratings.id,
        createdAt: ratings.createdAt,
        rating: ratings.rating,
        review: ratings.review,
        userId: ratings.userId,
        noteId: ratings.noteId,
        user: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(ratings)
      .leftJoin(users, eq(ratings.userId, users.id))
      .where(eq(ratings.noteId, noteId))
      .orderBy(desc(ratings.createdAt));

    return results.map(result => {
      const { user: userJson, ...ratingData } = result;
      const user = userJson 
        ? JSON.parse(userJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
        : {
            id: ratingData.userId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          };

      return { ...ratingData, user };
    });
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const comment = {
      id: randomUUID(),
      ...insertComment,
      parentId: insertComment.parentId || null,
      createdAt: Date.now(),
    };
    await db.insert(comments).values(comment);
    return comment;
  }

  async getNoteComments(noteId: string): Promise<CommentWithUser[]> {
    const results = await db
      .select({
        id: comments.id,
        createdAt: comments.createdAt,
        content: comments.content,
        userId: comments.userId,
        noteId: comments.noteId,
        parentId: comments.parentId,
        user: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.noteId, noteId))
      .orderBy(desc(comments.createdAt));

    return results.map(result => {
      const { user: userJson, ...commentData } = result;
      const user = userJson 
        ? JSON.parse(userJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
        : {
            id: commentData.userId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          };

      return { ...commentData, user };
    });
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const bookmark = {
      id: randomUUID(),
      ...insertBookmark,
      createdAt: Date.now(),
    };
    await db.insert(bookmarks).values(bookmark);
    return bookmark;
  }

  async removeBookmark(noteId: string, userId: string): Promise<void> {
    await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.noteId, noteId), eq(bookmarks.userId, userId)));
  }

  async createLike(insertLike: InsertLike): Promise<Like> {
    const like = {
      id: randomUUID(),
      ...insertLike,
      createdAt: Date.now(),
    };
    await db.insert(likes).values(like);
    return like;
  }

  async removeLike(noteId: string, userId: string): Promise<void> {
    await db
      .delete(likes)
      .where(and(eq(likes.noteId, noteId), eq(likes.userId, userId)));
  }

  async isLiked(noteId: string, userId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(likes)
      .where(and(eq(likes.noteId, noteId), eq(likes.userId, userId)))
      .limit(1);
    return result.length > 0;
  }

  async getNoteLikesCount(noteId: string): Promise<number> {
    const [countRow] = await db
      .select({ count: sql<number>`count(*)` })
      .from(likes)
      .where(eq(likes.noteId, noteId));
    return countRow?.count || 0;
  }

  async getUserBookmarks(userId: string): Promise<NoteWithUploader[]> {
    const results = await db
      .select({
        id: notes.id,
        createdAt: notes.createdAt,
        description: notes.description,
        title: notes.title,
        subject: notes.subject,
        tags: notes.tags,
        course: notes.course,
        professor: notes.professor,
        semester: notes.semester,
        fileType: notes.fileType,
        fileName: notes.fileName,
        fileSize: notes.fileSize,
        filePath: notes.filePath,
        cloudinaryUrl: notes.cloudinaryUrl,
        thumbnailPath: notes.thumbnailPath,
        uploaderId: notes.uploaderId,
        downloads: notes.downloads,
        views: notes.views,
        rating: notes.rating,
        ratingCount: notes.ratingCount,
        isFeatured: notes.isFeatured,
        isPublic: notes.isPublic,
        uploader: sql<string>`json_object(
          'id', ${users.id},
          'username', ${users.username},
          'avatar', COALESCE(${users.avatar}, NULL),
          'reputation', ${users.reputation}
        )::text`,
      })
      .from(bookmarks)
      .leftJoin(notes, eq(bookmarks.noteId, notes.id))
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(and(
        eq(bookmarks.userId, userId),
        sql`${notes.id} IS NOT NULL` // Ensure note exists
      ))
      .orderBy(desc(bookmarks.createdAt));

    return results
      .filter(result => result.id !== null) // Double check for null values
      .map(result => {
        const { uploader: uploaderJson, ...noteData } = result;
        const uploader = uploaderJson 
          ? JSON.parse(uploaderJson) as { id: string; username: string; avatar: string | undefined; reputation: number }
          : {
              id: noteData.uploaderId!,
              username: 'Unknown',
              avatar: undefined,
              reputation: 0,
            };

        return { 
          ...noteData,
          // Cast non-null fields
          id: noteData.id!,
          title: noteData.title!,
          subject: noteData.subject!,
          fileType: noteData.fileType!,
          fileName: noteData.fileName!,
          fileSize: noteData.fileSize!,
          filePath: noteData.filePath!,
          uploaderId: noteData.uploaderId!,
          uploader
        } as NoteWithUploader; // Cast to ensure all required fields are present
    });
  }

  async isBookmarked(noteId: string, userId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.noteId, noteId), eq(bookmarks.userId, userId)))
      .limit(1);
    return result.length > 0;
  }

  async getNoteWithDetails(id: string, userId?: string): Promise<NoteWithDetails | undefined> {
    const note = await this.getNoteWithUploader(id);
    if (!note) return undefined;

    const [commentsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(comments)
      .where(eq(comments.noteId, id));

    if (!userId) {
      return {
        ...note,
        commentsCount: commentsCount?.count || 0,
      };
    }

    const userRating = await this.getUserRating(id, userId);
    const isBookmarked = await this.isBookmarked(id, userId);
    const isLiked = await this.isLiked(id, userId);
    const likesCount = await this.getNoteLikesCount(id);

    return {
      ...note,
      commentsCount: commentsCount?.count || 0,
      isBookmarked,
      userRating: userRating?.rating,
      isLiked,
      likesCount,
    };
  }
}

export const storage = new SQLiteStorage();
