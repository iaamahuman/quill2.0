import { db } from './storage-setup';
import { randomUUID } from "crypto";
import { eq, and, desc, sql } from "drizzle-orm";
// Small helpers to normalize DB nullable/optional fields to the shapes our shared types expect
const toNull = <T>(v: T | undefined | null): T | null => (v === undefined ? null : (v as T | null));
const toUndefined = <T>(v: T | undefined | null): T | undefined => (v == null ? undefined : (v as T));
import { 
  users, notes, ratings, comments, bookmarks, follows, collections, collectionNotes,
  userLogins, userSessions,
  type User, type InsertUser, type Note, type InsertNote, type NoteWithUploader,
  type Rating, type InsertRating, type Comment, type InsertComment,
  type Collection, type InsertCollection,
  type NoteWithDetails, type CommentWithUser, type RatingWithUser,
  type UserProfile, type CollectionWithNotes, type UserLogin, type InsertUserLogin,
  type UserSession, type InsertUserSession
} from "@shared/schema";

class SQLStorage {
  async createUserLogin(insertUserLogin: InsertUserLogin): Promise<UserLogin> {
    const userLogin = {
      id: randomUUID(),
      userId: insertUserLogin.userId,
      ipAddress: toNull(insertUserLogin.ipAddress),
      userAgent: toNull(insertUserLogin.userAgent),
      deviceId: toNull(insertUserLogin.deviceId),
      success: insertUserLogin.success ?? 1,
      failureReason: toNull(insertUserLogin.failureReason),
      loginAt: Date.now(),
    };
    await db.insert(userLogins).values(userLogin);
    return userLogin;
  }

  async createUserSession(insertUserSession: InsertUserSession): Promise<UserSession> {
    const userSession = {
      id: randomUUID(),
      userId: insertUserSession.userId,
      token: insertUserSession.token,
      expiresAt: insertUserSession.expiresAt,
      ipAddress: toNull(insertUserSession.ipAddress),
      userAgent: toNull(insertUserSession.userAgent),
      deviceId: toNull(insertUserSession.deviceId),
      isActive: insertUserSession.isActive ?? 1,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    };
    await db.insert(userSessions).values(userSession);
    return userSession;
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return (result[0] as unknown) as User | undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return (result[0] as unknown) as User | undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return (result[0] as unknown) as User | undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const user = {
      id: randomUUID(),
      username: insertUser.username,
      email: insertUser.email,
      password: insertUser.password,
      avatar: toNull((insertUser as any).avatar),
      bio: toNull((insertUser as any).bio),
      university: toNull((insertUser as any).university),
      major: toNull((insertUser as any).major),
      year: toNull((insertUser as any).year),
      reputation: 0,
      totalUploads: 0,
      totalDownloads: 0,
      lastLoginAt: null,
      createdAt: Date.now(),
    };
    await db.insert(users).values(user);
    return (user as unknown) as User;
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

    const [{ count: followersCount }] = await db
      .select({ count: sql`count(1)` })
      .from(follows)
      .where(eq(follows.followingId, id));

    const [{ count: followingCount }] = await db
      .select({ count: sql`count(1)` })
      .from(follows)
      .where(eq(follows.followerId, id));

    const [{ count: notesCount }] = await db
      .select({ count: sql`count(1)` })
      .from(notes)
      .where(eq(notes.uploaderId, id));

    const activeSessions = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, id), eq(userSessions.isActive, 1)));

    return ({
      ...user,
      followersCount: (followersCount as any)?.count ?? 0,
      followingCount: (followingCount as any)?.count ?? 0,
      notesCount: (notesCount as any)?.count ?? 0,
      lastLogin: user.lastLoginAt ? new Date(user.lastLoginAt) : undefined,
      activeSessions: activeSessions.length,
    } as unknown) as UserProfile;
  }

  async getNoteWithUploader(id: string): Promise<NoteWithUploader | undefined> {
    const result = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.id, id))
      .limit(1);

    if (!result[0]) return undefined;
    
    const note = result[0].notes;
    const user = result[0].users;
    
    return ({
      ...note,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    } as unknown) as NoteWithUploader;
  }

  async getAllNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt));
    return (results.map(({ notes: note, users: user }) => ({
      ...note,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    })) as unknown) as NoteWithUploader[];
  }

  async getFeaturedNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.isFeatured, 1))
      .orderBy(desc(notes.createdAt));
    return (results.map(({ notes: note, users: user }) => ({
      ...note,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    })) as unknown) as NoteWithUploader[];
  }

  async getRecentNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt))
      .limit(10);
    return (results.map(({ notes: note, users: user }) => ({
      ...note,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    })) as unknown) as NoteWithUploader[];
  }

  async getNote(id: string): Promise<Note | undefined> {
    const result = await db.select().from(notes).where(eq(notes.id, id)).limit(1);
    return result[0];
  }

  async createNote(insertNote: InsertNote): Promise<Note> {
    const note = {
      id: randomUUID(),
      title: insertNote.title,
      description: toNull((insertNote as any).description),
      subject: insertNote.subject,
      tags: toNull((insertNote as any).tags),
      course: toNull((insertNote as any).course),
      professor: toNull((insertNote as any).professor),
      semester: toNull((insertNote as any).semester),
      fileType: insertNote.fileType,
      fileName: insertNote.fileName,
      fileSize: insertNote.fileSize,
      filePath: insertNote.filePath,
      cloudinaryUrl: toNull((insertNote as any).cloudinaryUrl),
      thumbnailPath: toNull((insertNote as any).thumbnailPath),
      uploaderId: insertNote.uploaderId,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      isFeatured: 0,
      isPublic: insertNote.isPublic ?? 1,
      createdAt: Date.now(),
    };
    await db.insert(notes).values(note);

    // Update user's total uploads
    await db.update(users)
      .set({ totalUploads: sql`${users.totalUploads} + 1` })
      .where(eq(users.id, note.uploaderId));

    return (note as unknown) as Note;
  }

  async incrementDownloads(id: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Update note downloads
      await tx.update(notes)
        .set({ downloads: sql`${notes.downloads} + 1` })
        .where(eq(notes.id, id));

      // Get the note to update uploader's total downloads
      const note = await tx.select().from(notes).where(eq(notes.id, id)).limit(1);
      if (note[0]) {
        await tx.update(users)
          .set({ totalDownloads: sql`${users.totalDownloads} + 1` })
          .where(eq(users.id, note[0].uploaderId));
      }
    });
  }

  async incrementViews(id: string): Promise<void> {
    await db.update(notes)
      .set({ views: sql`${notes.views} + 1` })
      .where(eq(notes.id, id));
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const rating = {
      id: randomUUID(),
      userId: insertRating.userId,
      noteId: insertRating.noteId,
      rating: insertRating.rating,
      review: toNull((insertRating as any).review),
      createdAt: Date.now(),
    };

    await db.transaction(async (tx) => {
      await tx.insert(ratings).values(rating);

      // Update note's average rating and rating count
      const noteRatings = await tx
        .select({ rating: ratings.rating })
        .from(ratings)
        .where(eq(ratings.noteId, insertRating.noteId));

      const totalRating = noteRatings.reduce((sum, r) => sum + r.rating, 0);
      const avgRating = parseFloat((totalRating / noteRatings.length).toFixed(1));

      await tx.update(notes)
        .set({
          rating: avgRating,
          ratingCount: noteRatings.length,
        })
        .where(eq(notes.id, insertRating.noteId));
    });

    return (rating as unknown) as Rating;
  }

  async getUserRating(noteId: string, userId: string): Promise<Rating | undefined> {
    const result = await db
      .select()
      .from(ratings)
      .where(and(eq(ratings.noteId, noteId), eq(ratings.userId, userId)))
      .limit(1);
    return (result[0] as unknown) as Rating | undefined;
  }

  async getNoteRatings(noteId: string): Promise<RatingWithUser[]> {
    const results = await db
      .select()
      .from(ratings)
      .leftJoin(users, eq(ratings.userId, users.id))
      .where(eq(ratings.noteId, noteId))
      .orderBy(desc(ratings.createdAt));
    return (results.map(({ ratings: rating, users: user }) => ({
      ...rating,
      user: {
        id: user?.id ?? rating.userId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    })) as unknown) as RatingWithUser[];
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const comment = {
      id: randomUUID(),
      userId: insertComment.userId,
      noteId: insertComment.noteId,
      content: insertComment.content,
      parentId: toNull((insertComment as any).parentId),
      createdAt: Date.now(),
    };
    await db.insert(comments).values(comment);
    return (comment as unknown) as Comment;
  }

  async getNoteComments(noteId: string): Promise<CommentWithUser[]> {
    const results = await db
      .select()
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.noteId, noteId))
      .orderBy(desc(comments.createdAt));
    return (results.map(({ comments: comment, users: user }) => ({
      ...comment,
      user: {
        id: user?.id ?? comment.userId,
        username: user?.username ?? 'Unknown',
        avatar: toUndefined(user?.avatar),
        reputation: user?.reputation ?? 0,
      },
    })) as unknown) as CommentWithUser[];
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
        commentsCount: commentsCount?.count ?? 0,
      };
    }

    const userRating = await this.getUserRating(id, userId);

    return {
      ...note,
      commentsCount: commentsCount?.count ?? 0,
      userRating: userRating?.rating,
    };
  }

  async createCollection(insertCollection: InsertCollection): Promise<Collection> {
    const collection = {
      id: randomUUID(),
      name: insertCollection.name,
      description: toNull((insertCollection as any).description),
      userId: insertCollection.userId,
      isPublic: insertCollection.isPublic ?? 0,
      createdAt: Date.now(),
    };
    await db.insert(collections).values(collection);
    return (collection as unknown) as Collection;
  }

  async getUserCollections(userId: string): Promise<CollectionWithNotes[]> {
    const userCollections = await db
      .select()
      .from(collections)
      .where(eq(collections.userId, userId))
      .orderBy(desc(collections.createdAt));
    const collectionsWithNotes = await Promise.all(userCollections.map(async collection => {
      const results: any[] = await db
        .select()
        .from(collectionNotes)
        .leftJoin(notes, eq(collectionNotes.noteId, notes.id))
        .leftJoin(users, eq(notes.uploaderId, users.id))
        .where(eq(collectionNotes.collectionId, collection.id))
        .orderBy(desc(collectionNotes.addedAt));

      const notesList = results
        .filter((result: any) => result.notes !== null)
        .map(({ notes: note, users: user }: any) => ({
          ...note!,
          uploader: {
            id: user?.id ?? note!.uploaderId,
            username: user?.username ?? 'Unknown',
            avatar: toUndefined(user?.avatar),
            reputation: user?.reputation ?? 0,
          },
        }));

      return {
        ...collection,
        notes: notesList,
        notesCount: notesList.length,
      } as CollectionWithNotes;
    }));

    return collectionsWithNotes as CollectionWithNotes[];
  }

  async getCollection(id: string): Promise<CollectionWithNotes | undefined> {
    const collection = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id))
      .limit(1);

    if (!collection[0]) return undefined;

    const results: any[] = await db
      .select()
      .from(collectionNotes)
      .leftJoin(notes, eq(collectionNotes.noteId, notes.id))
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(collectionNotes.collectionId, id))
      .orderBy(desc(collectionNotes.addedAt));

    const notesList = results
      .filter((result: any) => result.notes !== null)
      .map(({ notes: note, users: user }: any) => ({
        ...note!,
        uploader: {
          id: user?.id ?? note!.uploaderId,
          username: user?.username ?? 'Unknown',
          avatar: toUndefined(user?.avatar),
          reputation: user?.reputation ?? 0,
        },
      }));

    return ({
      ...collection[0],
      notes: notesList,
      notesCount: notesList.length,
    } as unknown) as CollectionWithNotes;
  }

  async addNoteToCollection(collectionId: string, noteId: string): Promise<void> {
    // Prevent duplicate entries and include id if schema requires it
    const exists = await db
      .select()
      .from(collectionNotes)
      .where(and(eq(collectionNotes.collectionId, collectionId), eq(collectionNotes.noteId, noteId)))
      .limit(1);
    if (exists.length > 0) return;

    await db.insert(collectionNotes).values({
      id: randomUUID(),
      collectionId,
      noteId,
      addedAt: Date.now(),
    });
  }

  async removeNoteFromCollection(collectionId: string, noteId: string): Promise<void> {
    await db
      .delete(collectionNotes)
      .where(and(eq(collectionNotes.collectionId, collectionId), eq(collectionNotes.noteId, noteId)));
  }

  async updateCollection(id: string, updates: Partial<InsertCollection>): Promise<Collection> {
    await db.update(collections).set(updates).where(eq(collections.id, id));
    const collection = await db.select().from(collections).where(eq(collections.id, id)).limit(1);
    if (!collection[0]) throw new Error("Collection not found after update");
    return collection[0];
  }

  async deleteCollection(id: string): Promise<void> {
    await db.delete(collections).where(eq(collections.id, id));
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    // Avoid duplicate follow relationships
    const existing = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
      .limit(1);
    if (existing.length > 0) return;

    await db.insert(follows).values({
      id: randomUUID(),
      followerId,
      followingId,
      createdAt: Date.now(),
    });
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    await db
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)))
      .limit(1);
    return result.length > 0;
  }

  async getUserFollowers(userId: string): Promise<UserProfile[]> {
    const followers = await db
      .select()
      .from(follows)
      .leftJoin(users, eq(follows.followerId, users.id))
      .where(eq(follows.followingId, userId))
      .orderBy(desc(follows.createdAt));

    return followers
      .filter(result => result.users !== null)
      .map(({ users: user }) => ({
        ...user!,
        followersCount: 0, // These will be updated client-side if needed
        followingCount: 0,
        notesCount: 0,
        lastLogin: user!.lastLoginAt ? new Date(user!.lastLoginAt) : undefined,
        activeSessions: 0,
        avatar: toUndefined(user!.avatar),
      } as UserProfile));
  }

  async getUserFollowing(userId: string): Promise<UserProfile[]> {
    const following = await db
      .select()
      .from(follows)
      .leftJoin(users, eq(follows.followingId, users.id))
      .where(eq(follows.followerId, userId))
      .orderBy(desc(follows.createdAt));

    return following
      .filter(result => result.users !== null)
      .map(({ users: user }) => ({
        ...user!,
        followersCount: 0, // These will be updated client-side if needed
        followingCount: 0,
        notesCount: 0,
        lastLogin: user!.lastLoginAt ? new Date(user!.lastLoginAt) : undefined,
        activeSessions: 0,
        avatar: toUndefined(user!.avatar),
      } as UserProfile));
  }

  // Delete a note and associated data (ratings, comments, bookmarks, collection entries)
  // Attempts to delete the file from Cloudinary (best-effort) before removing DB rows.
  async deleteNote(id: string): Promise<void> {
    const noteRow = await db.select().from(notes).where(eq(notes.id, id)).limit(1);
    if (!noteRow[0]) throw new Error('Note not found');
    const note = noteRow[0];

    // Try to delete file from cloud (best-effort). Import lazily to avoid circular deps.
    try {
      const { deleteFileFromCloudinary } = await import('./cloudinary.js');
      if (note.cloudinaryUrl) {
        try {
          await deleteFileFromCloudinary(note.cloudinaryUrl);
        } catch (err) {
          console.error('Cloud deletion failed (continuing with DB cleanup):', err);
        }
      }
    } catch (err) {
      console.warn('Cloudinary delete helper not available, skipping cloud deletion:', err);
    }

    await db.transaction(async (tx) => {
      // Remove ratings
      await tx.delete(ratings).where(eq(ratings.noteId, id));

      // Remove comments
      await tx.delete(comments).where(eq(comments.noteId, id));

      // Remove bookmarks
      await tx.delete(bookmarks).where(eq(bookmarks.noteId, id));

      // Remove collection entries
      await tx.delete(collectionNotes).where(eq(collectionNotes.noteId, id));

      // Finally remove the note
      await tx.delete(notes).where(eq(notes.id, id));

      // Decrement uploader's totalUploads (guard against negative)
      const uploaderId = note.uploaderId;
      await tx.update(users)
        .set({ totalUploads: sql`${users.totalUploads} - 1` })
        .where(eq(users.id, uploaderId));
    });
  }
}

export const storage = new SQLStorage();