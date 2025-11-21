import { db } from './storage-setup';
import { randomUUID } from "crypto";
import { eq, and, desc, sql } from "drizzle-orm";
import type { DataStore } from './storage-interface';
import { 
  users, notes, ratings, comments, bookmarks, follows, collections, collectionNotes,
  userLogins, userSessions,
  type User, type InsertUser, type Note, type InsertNote, type NoteWithUploader,
  type Rating, type InsertRating, type Comment, type InsertComment,
  type Bookmark, type InsertBookmark, type Collection, type InsertCollection,
  type NoteWithDetails, type CommentWithUser, type RatingWithUser,
  type UserProfile, type CollectionWithNotes, type UserLogin, type InsertUserLogin,
  type UserSession, type InsertUserSession
} from "@shared/schema";

export class SQLStorage implements DataStore {
  async createUserLogin(insertUserLogin: InsertUserLogin): Promise<UserLogin> {
    const userLogin = {
      id: randomUUID(),
      ...insertUserLogin,
      loginAt: Date.now(),
      ipAddress: insertUserLogin.ipAddress ?? null,
      userAgent: insertUserLogin.userAgent ?? null,
      deviceId: insertUserLogin.deviceId ?? null,
      success: insertUserLogin.success ?? 1,
      failureReason: insertUserLogin.failureReason ?? null,
    } satisfies UserLogin;
    await db.insert(userLogins).values(userLogin);
    return userLogin;
  }

  async createUserSession(insertUserSession: InsertUserSession): Promise<UserSession> {
    const userSession = {
      id: randomUUID(),
      ...insertUserSession,
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      ipAddress: insertUserSession.ipAddress ?? null,
      userAgent: insertUserSession.userAgent ?? null,
      deviceId: insertUserSession.deviceId ?? null,
      isActive: insertUserSession.isActive ?? 1,
    } satisfies UserSession;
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
      reputation: 0,
      totalUploads: 0,
      totalDownloads: 0,
      lastLoginAt: null,
      createdAt: Date.now(),
      avatar: insertUser.avatar ?? null,
      bio: insertUser.bio ?? null,
      university: insertUser.university ?? null,
      major: insertUser.major ?? null,
      year: insertUser.year ?? null,
    } satisfies User;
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
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(follows)
      .where(eq(follows.followingId, id));

    const [followingCount] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(follows)
      .where(eq(follows.followerId, id));

    const [notesCount] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(notes)
      .where(eq(notes.uploaderId, id));

    const activeSessions = await db
      .select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, id), eq(userSessions.isActive, 1)));

    return {
      ...user,
      followersCount: followersCount.count,
      followingCount: followingCount.count,
      notesCount: notesCount.count,
      lastLogin: user.lastLoginAt ? new Date(user.lastLoginAt) : undefined,
      activeSessions: activeSessions.length,
      isFollowing: false, // Default value since this is just the user's own profile
    };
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

    return {
      ...note,
      cloudinaryUrl: note.cloudinaryUrl ?? null,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
      },
    } satisfies NoteWithUploader;
  }

  async getAllNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt));

    return results.map(({ notes: note, users: user }) => ({
      ...note,
      cloudinaryUrl: note.cloudinaryUrl ?? null,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
      },
    } satisfies NoteWithUploader));
  }

  async getNotesByUser(userId: string): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.uploaderId, userId))
      .orderBy(desc(notes.createdAt));

    return results.map(({ notes: note, users: user }) => ({
      ...note,
      cloudinaryUrl: note.cloudinaryUrl ?? null,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
      },
    } satisfies NoteWithUploader));
  }

  async getFeaturedNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(notes.isFeatured, 1))
      .orderBy(desc(notes.createdAt));

    return results.map(({ notes: note, users: user }) => ({
      ...note,
      cloudinaryUrl: note.cloudinaryUrl ?? null,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
      },
    } satisfies NoteWithUploader));
  }

  async getRecentNotes(): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(notes)
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .orderBy(desc(notes.createdAt))
      .limit(10);

    return results.map(({ notes: note, users: user }) => ({
      ...note,
      cloudinaryUrl: note.cloudinaryUrl ?? null,
      uploader: {
        id: user?.id ?? note.uploaderId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
        reputation: user?.reputation ?? 0,
      },
    } satisfies NoteWithUploader));
  }

  async getNote(id: string): Promise<Note | undefined> {
    const result = await db.select().from(notes).where(eq(notes.id, id)).limit(1);
    return result[0];
  }

  async createNote(insertNote: InsertNote): Promise<Note> {
    const note = {
      id: randomUUID(),
      ...insertNote,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      isFeatured: 0,
      isPublic: insertNote.isPublic ?? 1,
      createdAt: Date.now(),
      description: insertNote.description ?? null,
      tags: insertNote.tags ?? null,
      course: insertNote.course ?? null,
      professor: insertNote.professor ?? null,
      semester: insertNote.semester ?? null,
      thumbnailPath: insertNote.thumbnailPath ?? null,
      cloudinaryUrl: insertNote.cloudinaryUrl ?? null,
    } satisfies Note;

    await db.insert(notes).values(note);

    // Update user's total uploads
    await db.update(users)
      .set({ totalUploads: sql`total_uploads + 1` })
      .where(eq(users.id, note.uploaderId));

    return note;
  }

  async incrementDownloads(id: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Update note downloads
      await tx.update(notes)
        .set({ downloads: sql`downloads + 1` })
        .where(eq(notes.id, id));

      // Get the note to update uploader's total downloads
      const note = await tx.select().from(notes).where(eq(notes.id, id)).limit(1);
      if (note[0]) {
        await tx.update(users)
          .set({ totalDownloads: sql`total_downloads + 1` })
          .where(eq(users.id, note[0].uploaderId));
      }
    });
  }

  async incrementViews(id: string): Promise<void> {
    await db.update(notes)
      .set({ views: sql`views + 1` })
      .where(eq(notes.id, id));
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const rating = {
      id: randomUUID(),
      ...insertRating,
      createdAt: Date.now(),
      review: insertRating.review ?? null,
    } satisfies Rating;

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
      .select()
      .from(ratings)
      .leftJoin(users, eq(ratings.userId, users.id))
      .where(eq(ratings.noteId, noteId))
      .orderBy(desc(ratings.createdAt));

    return results.map(({ ratings: rating, users: user }) => ({
      ...rating,
      user: {
        id: user?.id ?? rating.userId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
      },
    } satisfies RatingWithUser));
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const comment = {
      id: randomUUID(),
      ...insertComment,
      parentId: insertComment.parentId ?? null,
      createdAt: Date.now(),
    } satisfies Comment;
    await db.insert(comments).values(comment);
    return comment;
  }

  async getNoteComments(noteId: string): Promise<CommentWithUser[]> {
    const results = await db
      .select()
      .from(comments)
      .leftJoin(users, eq(comments.userId, users.id))
      .where(eq(comments.noteId, noteId))
      .orderBy(desc(comments.createdAt));

    return results.map(({ comments: comment, users: user }) => ({
      ...comment,
      user: {
        id: user?.id ?? comment.userId,
        username: user?.username ?? 'Unknown',
        avatar: user?.avatar ?? undefined,
      },
      replies: [], // Empty array since we don't load replies in this context
    } satisfies CommentWithUser));
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const bookmark = {
      id: randomUUID(),
      ...insertBookmark,
      createdAt: Date.now(),
    } satisfies Bookmark;
    await db.insert(bookmarks).values(bookmark);
    return bookmark;
  }

  async removeBookmark(noteId: string, userId: string): Promise<void> {
    await db
      .delete(bookmarks)
      .where(and(eq(bookmarks.noteId, noteId), eq(bookmarks.userId, userId)));
  }

  async isBookmarked(noteId: string, userId: string): Promise<boolean> {
    const result = await db
      .select()
      .from(bookmarks)
      .where(and(eq(bookmarks.noteId, noteId), eq(bookmarks.userId, userId)))
      .limit(1);
    return result.length > 0;
  }

  async getUserBookmarks(userId: string): Promise<NoteWithUploader[]> {
    const results = await db
      .select()
      .from(bookmarks)
      .leftJoin(notes, eq(bookmarks.noteId, notes.id))
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(bookmarks.userId, userId))
      .orderBy(desc(notes.createdAt));

    return results
      .filter(result => result.notes !== null)
      .map(({ notes: note, users: user }) => ({
        ...note!,
        cloudinaryUrl: note!.cloudinaryUrl ?? null,
        uploader: {
          id: user?.id ?? note!.uploaderId,
          username: user?.username ?? 'Unknown',
          avatar: user?.avatar ?? undefined,
          reputation: user?.reputation ?? 0,
        },
      } satisfies NoteWithUploader));
  }

  async getNoteWithDetails(id: string, userId?: string): Promise<NoteWithDetails | undefined> {
    const note = await this.getNoteWithUploader(id);
    if (!note) return undefined;

    const [commentsCount] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(comments)
      .where(eq(comments.noteId, id));

    if (!userId) {
      return {
        ...note,
        commentsCount: commentsCount.count,
      } satisfies NoteWithDetails;
    }

    const userRating = await this.getUserRating(id, userId);
    const isBookmarked = await this.isBookmarked(id, userId);

    return {
      ...note,
      commentsCount: commentsCount.count,
      isBookmarked,
      userRating: userRating?.rating,
    } satisfies NoteWithDetails;
  }

  async createCollection(insertCollection: InsertCollection): Promise<Collection> {
    const collection = {
      id: randomUUID(),
      ...insertCollection,
      createdAt: Date.now(),
      description: insertCollection.description ?? null,
      isPublic: insertCollection.isPublic ?? 0,
    } satisfies Collection;
    await db.insert(collections).values(collection);
    return collection;
  }

  async getUserCollections(userId: string): Promise<CollectionWithNotes[]> {
    const userCollections = await db
      .select()
      .from(collections)
      .where(eq(collections.userId, userId))
      .orderBy(desc(collections.createdAt));

    const collectionsWithNotes = await Promise.all(userCollections.map(async collection => {
      type CollectionNote = { 
        id: string; 
        noteId: string; 
        collectionId: string; 
        addedAt: number;
      };

      type JoinResult = {
        notes: Note | null;
        users: User | null;
        collectionNotes: CollectionNote;
      };

      const results = await db
        .select({
          collectionNotes: collectionNotes,
          notes: notes,
          users: users,
        })
        .from(collectionNotes)
        .leftJoin(notes, eq(collectionNotes.noteId, notes.id))
        .leftJoin(users, eq(notes.uploaderId, users.id))
        .where(eq(collectionNotes.collectionId, collection.id))
        .orderBy(desc(collectionNotes.addedAt)) as JoinResult[];

      const notesWithUploader = results
        .filter((result): result is JoinResult & { notes: Note } => result.notes !== null)
        .map(({ notes: note, users: user }) => ({
          ...note,
          cloudinaryUrl: note.cloudinaryUrl ?? null,
          uploader: {
            id: user?.id ?? note.uploaderId,
            username: user?.username ?? 'Unknown',
            avatar: user?.avatar ?? undefined,
            reputation: user?.reputation ?? 0,
          },
        } satisfies NoteWithUploader));

      return {
        ...collection,
        notes: notesWithUploader,
        notesCount: notesWithUploader.length,
      } satisfies CollectionWithNotes;
    }));

    return collectionsWithNotes;
  }

  async getCollection(id: string): Promise<CollectionWithNotes | undefined> {
    const collection = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id))
      .limit(1);

    if (!collection[0]) return undefined;

    type CollectionNote = { 
      id: string; 
      noteId: string; 
      collectionId: string; 
      addedAt: number;
    };

    type JoinResult = {
      notes: Note | null;
      users: User | null;
      collectionNotes: CollectionNote;
    };

    const results = await db
      .select({
        collectionNotes: collectionNotes,
        notes: notes,
        users: users,
      })
      .from(collectionNotes)
      .leftJoin(notes, eq(collectionNotes.noteId, notes.id))
      .leftJoin(users, eq(notes.uploaderId, users.id))
      .where(eq(collectionNotes.collectionId, id))
      .orderBy(desc(collectionNotes.addedAt)) as JoinResult[];

    const notesWithUploader = results
      .filter((result): result is JoinResult & { notes: Note } => result.notes !== null)
      .map(({ notes: note, users: user }) => ({
        ...note,
        cloudinaryUrl: note.cloudinaryUrl ?? null,
        uploader: {
          id: user?.id ?? note.uploaderId,
          username: user?.username ?? 'Unknown',
          avatar: user?.avatar ?? undefined,
          reputation: user?.reputation ?? 0,
        },
      } satisfies NoteWithUploader));

    return {
      ...collection[0],
      notes: notesWithUploader,
      notesCount: notesWithUploader.length,
    } satisfies CollectionWithNotes;
  }

  async addNoteToCollection(collectionId: string, noteId: string): Promise<void> {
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
    await db.update(collections).set({
      ...updates,
      description: updates.description ?? null,
      isPublic: updates.isPublic ?? undefined,
    }).where(eq(collections.id, id));
    const collection = await db.select().from(collections).where(eq(collections.id, id)).limit(1);
    if (!collection[0]) throw new Error("Collection not found after update");
    return collection[0];
  }

  async deleteCollection(id: string): Promise<void> {
    await db.delete(collections).where(eq(collections.id, id));
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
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
    const results = await db
      .select()
      .from(follows)
      .leftJoin(users, eq(follows.followerId, users.id))
      .where(eq(follows.followingId, userId))
      .orderBy(desc(follows.createdAt));

    return await Promise.all(results
      .filter(result => result.users !== null)
      .map(async ({ users: user }) => {
        const [followersCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(follows)
          .where(eq(follows.followingId, user!.id));

        const [followingCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(follows)
          .where(eq(follows.followerId, user!.id));

        const [notesCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(notes)
          .where(eq(notes.uploaderId, user!.id));

        const activeSessions = await db
          .select()
          .from(userSessions)
          .where(and(eq(userSessions.userId, user!.id), eq(userSessions.isActive, 1)));

        return {
          ...user!,
          followersCount: followersCount.count,
          followingCount: followingCount.count,
          notesCount: notesCount.count,
          lastLogin: user!.lastLoginAt ? new Date(user!.lastLoginAt) : undefined,
          activeSessions: activeSessions.length,
          isFollowing: true, // These users are followers
        } satisfies UserProfile;
      }));
  }

  async getUserFollowing(userId: string): Promise<UserProfile[]> {
    const results = await db
      .select()
      .from(follows)
      .leftJoin(users, eq(follows.followingId, users.id))
      .where(eq(follows.followerId, userId))
      .orderBy(desc(follows.createdAt));

    return await Promise.all(results
      .filter(result => result.users !== null)
      .map(async ({ users: user }) => {
        const [followersCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(follows)
          .where(eq(follows.followingId, user!.id));

        const [followingCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(follows)
          .where(eq(follows.followerId, user!.id));

        const [notesCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(notes)
          .where(eq(notes.uploaderId, user!.id));

        const activeSessions = await db
          .select()
          .from(userSessions)
          .where(and(eq(userSessions.userId, user!.id), eq(userSessions.isActive, 1)));

        return {
          ...user!,
          followersCount: followersCount.count,
          followingCount: followingCount.count,
          notesCount: notesCount.count,
          lastLogin: user!.lastLoginAt ? new Date(user!.lastLoginAt) : undefined,
          activeSessions: activeSessions.length,
          isFollowing: true, // Since we know these are being followed
        } satisfies UserProfile;
      }));
  }
}

export const storage = new SQLStorage();