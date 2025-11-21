import { 
  type User, type InsertUser, type Note, type InsertNote, type NoteWithUploader,
  type Rating, type InsertRating, type Comment, type InsertComment,
  type Bookmark, type InsertBookmark, type Collection, type InsertCollection,
  type NoteWithDetails, type CommentWithUser, type RatingWithUser,
  type UserProfile, type CollectionWithNotes, type UserLogin, type InsertUserLogin,
  type UserSession, type InsertUserSession
} from "@shared/schema";
import { randomUUID } from "crypto";

// In-memory storage maps
const usersMap = new Map<string, User>();
const notesMap = new Map<string, Note>();
const userLoginsArray: UserLogin[] = [];
const userSessionsArray: UserSession[] = [];
const ratingsArray: Rating[] = [];
const commentsArray: Comment[] = [];
const bookmarksArray: Bookmark[] = [];

export class InMemoryStorage {
  async createUserLogin(insertUserLogin: InsertUserLogin): Promise<UserLogin> {
    const userLogin: UserLogin = {
      id: randomUUID(),
      userId: insertUserLogin.userId,
      loginAt: Date.now(),
      ipAddress: insertUserLogin.ipAddress ?? null,
      userAgent: insertUserLogin.userAgent ?? null,
      deviceId: insertUserLogin.deviceId ?? null,
      success: insertUserLogin.success ?? 1,
      failureReason: insertUserLogin.failureReason ?? null,
    };
    userLoginsArray.push(userLogin);
    return userLogin;
  }

  async createUserSession(insertUserSession: InsertUserSession): Promise<UserSession> {
    const userSession: UserSession = {
      id: randomUUID(),
      userId: insertUserSession.userId,
      token: insertUserSession.token,
      createdAt: Date.now(),
      expiresAt: insertUserSession.expiresAt,
      lastActivityAt: Date.now(),
      ipAddress: insertUserSession.ipAddress ?? null,
      userAgent: insertUserSession.userAgent ?? null,
      deviceId: insertUserSession.deviceId ?? null,
      isActive: insertUserSession.isActive ?? 1,
    };
    userSessionsArray.push(userSession);
    return userSession;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error("User not found");
    
    const updatedUser = {
      ...user,
      ...updates,
    };
    
    usersMap.set(id, updatedUser);
    return updatedUser;
  }

  async getFeaturedNotes(): Promise<NoteWithUploader[]> {
    // For demo, return all notes as featured
    return this.getAllNotes();
  }

  async getRecentNotes(): Promise<NoteWithUploader[]> {
    // For demo, return all notes as recent
    return this.getAllNotes();
  }

  async getNoteWithDetails(id: string, userId?: string): Promise<NoteWithDetails | undefined> {
    const note = await this.getNoteWithUploader(id);
    if (!note) return undefined;

    const commentsCount = commentsArray.filter(c => c.noteId === id).length;
    if (!userId) {
      return {
        ...note,
        commentsCount,
      };
    }

    const userRating = await this.getUserRating(id, userId);
    const isBookmarked = await this.isBookmarked(id, userId);

    return {
      ...note,
      commentsCount,
      isBookmarked,
      userRating: userRating?.rating,
    };
  }
  
  async getUser(id: string): Promise<User | undefined> {
    return usersMap.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    for (const user of usersMap.values()) {
      if (user.username === username) return user;
    }
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const user of usersMap.values()) {
      if (user.email === email) return user;
    }
    return undefined;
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
      lastLoginAt: null,
      createdAt: Date.now(),
    };
    usersMap.set(id, user);
    return user;
  }

  async updateUserProfile(id: string, updates: Partial<InsertUser>): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error("User not found");
    Object.assign(user, updates);
    usersMap.set(id, user);
    return user;
  }

  async getUserProfile(id: string): Promise<UserProfile | undefined> {
    const user = await this.getUser(id);
    if (!user) return undefined;
    return {
      ...user,
      followersCount: 0,
      followingCount: 0,
      notesCount: 0,
      isFollowing: false,
      lastLogin: user.lastLoginAt ? new Date(user.lastLoginAt) : undefined,
      activeSessions: userSessionsArray.filter(s => s.userId === id && s.isActive === 1).length
    };
  }

  async getNote(id: string): Promise<Note | undefined> {
    return notesMap.get(id);
  }

  async getNoteWithUploader(id: string): Promise<NoteWithUploader | undefined> {
    const note = notesMap.get(id);
    if (!note) return undefined;
    const uploader = usersMap.get(note.uploaderId);
    return {
      ...note,
      uploader: uploader ? {
        id: uploader.id,
        username: uploader.username,
        avatar: uploader.avatar ?? undefined,
        reputation: uploader.reputation,
      } : {
        id: note.uploaderId,
        username: "Unknown",
        avatar: undefined,
        reputation: 0,
      },
      cloudinaryUrl: note.cloudinaryUrl ?? null,
    };
  }

  async getAllNotes(): Promise<NoteWithUploader[]> {
    return Array.from(notesMap.values()).map(note => {
      const uploader = usersMap.get(note.uploaderId);
      return {
        ...note,
        uploader: uploader ? {
          id: uploader.id,
          username: uploader.username,
          avatar: uploader.avatar ?? undefined,
          reputation: uploader.reputation,
        } : {
          id: note.uploaderId,
          username: "Unknown",
          avatar: undefined,
          reputation: 0,
        },
        cloudinaryUrl: note.cloudinaryUrl ?? null,
      };
    });
  }

  async getNotesByUser(userId: string): Promise<NoteWithUploader[]> {
    const userNotes = Array.from(notesMap.values())
      .filter(note => note.uploaderId === userId)
      .map(note => {
        const uploader = usersMap.get(note.uploaderId);
        return {
          ...note,
          uploader: uploader ? {
            id: uploader.id,
            username: uploader.username,
            avatar: uploader.avatar ?? undefined,
            reputation: uploader.reputation,
          } : {
            id: note.uploaderId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          },
          cloudinaryUrl: note.cloudinaryUrl ?? null,
        };
      });
    return userNotes;
  }

  async searchNotes(query: string): Promise<NoteWithUploader[]> {
    return [];
  }

  async createNote(insertNote: InsertNote): Promise<Note> {
    const id = randomUUID();
    const note: Note = {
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
      cloudinaryUrl: insertNote.cloudinaryUrl ?? null,
      thumbnailPath: insertNote.thumbnailPath ?? null,
      uploaderId: insertNote.uploaderId,
      downloads: 0,
      views: 0,
      rating: 0,
      ratingCount: 0,
      isFeatured: 0,
      isPublic: insertNote.isPublic ?? 1,
      createdAt: Date.now(),
    };
    notesMap.set(id, note);
    return note;
  }

  async updateNote(id: string, updates: Partial<InsertNote>): Promise<Note> {
    const existingNote = await this.getNote(id);
    if (!existingNote) throw new Error("Note not found");

    const updatedNote: Note = {
      ...existingNote,
      ...updates,
      isFeatured: existingNote.isFeatured,
      isPublic: updates.isPublic ?? existingNote.isPublic ?? 1,
      rating: existingNote.rating,
      downloads: existingNote.downloads,
      views: existingNote.views,
      ratingCount: existingNote.ratingCount,
      createdAt: existingNote.createdAt,
    };
    
    notesMap.set(id, updatedNote);
    return updatedNote;
  }

  async incrementDownloads(id: string): Promise<void> {
    const note = notesMap.get(id);
    if (note) {
      note.downloads += 1;
      notesMap.set(id, note);
    }
  }

  async incrementViews(id: string): Promise<void> {
    const note = notesMap.get(id);
    if (note) {
      note.views += 1;
      notesMap.set(id, note);
    }
  }

  async createRating(insertRating: InsertRating): Promise<Rating> {
    const rating: Rating = {
      id: randomUUID(),
      noteId: insertRating.noteId,
      userId: insertRating.userId,
      rating: insertRating.rating,
      review: insertRating.review ?? null,
      createdAt: Date.now(),
    };
    
    // Update the note's average rating
    const note = notesMap.get(insertRating.noteId);
    if (note) {
      const noteRatings = ratingsArray.filter(r => r.noteId === note.id);
      const totalRating = noteRatings.reduce((sum, r) => sum + r.rating, 0) + rating.rating;
      note.rating = parseFloat((totalRating / (noteRatings.length + 1)).toFixed(1));
      note.ratingCount = noteRatings.length + 1;
      notesMap.set(note.id, note);
    }
    
    ratingsArray.push(rating);
    return rating;
  }

  async getUserRating(noteId: string, userId: string): Promise<Rating | undefined> {
    return ratingsArray.find(r => r.noteId === noteId && r.userId === userId);
  }

  async getNoteRatings(noteId: string): Promise<RatingWithUser[]> {
    return ratingsArray
      .filter(rating => rating.noteId === noteId)
      .map(rating => {
        const user = usersMap.get(rating.userId);
        return {
          ...rating,
          user: user ? {
            id: user.id,
            username: user.username,
            avatar: user.avatar ?? undefined,
            reputation: user.reputation,
          } : {
            id: rating.userId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          }
        };
      });
  }

  async updateRating(id: string, rating: number, review?: string): Promise<Rating> {
    return {
      id,
      noteId: "",
      userId: "",
      rating,
      review: review ?? null,
      createdAt: Date.now(),
    };
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const comment: Comment = {
      id: randomUUID(),
      noteId: insertComment.noteId,
      userId: insertComment.userId,
      content: insertComment.content,
      parentId: insertComment.parentId ?? null,
      createdAt: Date.now(),
    };
    commentsArray.push(comment);
    return comment;
  }

  async getNoteComments(noteId: string): Promise<CommentWithUser[]> {
    return commentsArray
      .filter(comment => comment.noteId === noteId)
      .map(comment => {
        const user = usersMap.get(comment.userId);
        return {
          ...comment,
          user: user ? {
            id: user.id,
            username: user.username,
            avatar: user.avatar ?? undefined,
            reputation: user.reputation,
          } : {
            id: comment.userId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          }
        };
      });
  }

  async getCommentReplies(parentId: string): Promise<CommentWithUser[]> {
    return [];
  }

  async updateComment(id: string, content: string): Promise<Comment> {
    return {
      id,
      noteId: "",
      userId: "",
      content,
      parentId: null,
      createdAt: Date.now(),
    };
  }

  async deleteComment(id: string): Promise<void> {
    return;
  }

  async createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark> {
    const bookmark: Bookmark = {
      id: randomUUID(),
      noteId: insertBookmark.noteId,
      userId: insertBookmark.userId,
      createdAt: Date.now(),
    };
    bookmarksArray.push(bookmark);
    return bookmark;
  }

  async removeBookmark(noteId: string, userId: string): Promise<void> {
    const index = bookmarksArray.findIndex((b: Bookmark) => b.noteId === noteId && b.userId === userId);
    if (index !== -1) {
      bookmarksArray.splice(index, 1);
    }
  }

  async getUserBookmarks(userId: string): Promise<NoteWithUploader[]> {
    const bookmarked = Array.from(notesMap.values())
      .filter(note => bookmarksArray.some((b: Bookmark) => b.noteId === note.id && b.userId === userId))
      .map(note => {
        const uploader = usersMap.get(note.uploaderId);
        return {
          ...note,
          uploader: uploader ? {
            id: uploader.id,
            username: uploader.username,
            avatar: uploader.avatar ?? undefined,
            reputation: uploader.reputation,
          } : {
            id: note.uploaderId,
            username: 'Unknown',
            avatar: undefined,
            reputation: 0,
          },
          cloudinaryUrl: note.cloudinaryUrl ?? null,
        };
      });
    return bookmarked;
  }

  async isBookmarked(noteId: string, userId: string): Promise<boolean> {
    return bookmarksArray.some((b: Bookmark) => b.noteId === noteId && b.userId === userId);
  }

  async createCollection(insertCollection: InsertCollection): Promise<Collection> {
    return {
      id: randomUUID(),
      name: insertCollection.name,
      description: insertCollection.description ?? null,
      userId: insertCollection.userId,
      isPublic: insertCollection.isPublic ?? 0,
      createdAt: Date.now(),
    };
  }

  async getUserCollections(userId: string): Promise<CollectionWithNotes[]> {
    return [];
  }

  async getCollection(id: string): Promise<CollectionWithNotes | undefined> {
    return undefined;
  }

  async addNoteToCollection(collectionId: string, noteId: string): Promise<void> {
    return;
  }

  async removeNoteFromCollection(collectionId: string, noteId: string): Promise<void> {
    return;
  }

  async updateCollection(id: string, updates: Partial<InsertCollection>): Promise<Collection> {
    return {
      id,
      name: "",
      description: null,
      userId: "",
      isPublic: 0,
      createdAt: Date.now(),
    };
  }

  async deleteCollection(id: string): Promise<void> {
    return;
  }

  async followUser(followerId: string, followingId: string): Promise<void> {
    return;
  }

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    return;
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    return false;
  }

  async getUserFollowers(userId: string): Promise<UserProfile[]> {
    return [];
  }

  async getUserFollowing(userId: string): Promise<UserProfile[]> {
    return [];
  }
}