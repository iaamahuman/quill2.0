import type { 
  User, InsertUser, Note, InsertNote, NoteWithUploader,
  Rating, InsertRating, Comment, InsertComment,
  Bookmark, InsertBookmark, Collection, InsertCollection,
  NoteWithDetails, CommentWithUser, RatingWithUser,
  UserProfile, CollectionWithNotes, UserLogin, InsertUserLogin,
  UserSession, InsertUserSession
} from "@shared/schema";

export interface DataStore {
  // User methods
  createUserLogin(insertUserLogin: InsertUserLogin): Promise<UserLogin>;
  createUserSession(insertUserSession: InsertUserSession): Promise<UserSession>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  getUserProfile(id: string): Promise<UserProfile | undefined>;

  // Note methods
  getNoteWithUploader(id: string): Promise<NoteWithUploader | undefined>;
  getAllNotes(): Promise<NoteWithUploader[]>;
  getFeaturedNotes(): Promise<NoteWithUploader[]>;
  getRecentNotes(): Promise<NoteWithUploader[]>;
  getNote(id: string): Promise<Note | undefined>;
  getNotesByUser(userId: string): Promise<NoteWithUploader[]>;
  createNote(insertNote: InsertNote): Promise<Note>;
  incrementDownloads(id: string): Promise<void>;
  incrementViews(id: string): Promise<void>;

  // Rating methods
  createRating(insertRating: InsertRating): Promise<Rating>;
  getUserRating(noteId: string, userId: string): Promise<Rating | undefined>;
  getNoteRatings(noteId: string): Promise<RatingWithUser[]>;

  // Comment methods
  createComment(insertComment: InsertComment): Promise<Comment>;
  getNoteComments(noteId: string): Promise<CommentWithUser[]>;

  // Bookmark methods
  createBookmark(insertBookmark: InsertBookmark): Promise<Bookmark>;
  removeBookmark(noteId: string, userId: string): Promise<void>;
  isBookmarked(noteId: string, userId: string): Promise<boolean>;
  getUserBookmarks(userId: string): Promise<NoteWithUploader[]>;

  // Combined methods
  getNoteWithDetails(id: string, userId?: string): Promise<NoteWithDetails | undefined>;

  // Collection methods
  createCollection(insertCollection: InsertCollection): Promise<Collection>;
  getUserCollections(userId: string): Promise<CollectionWithNotes[]>;
  getCollection(id: string): Promise<CollectionWithNotes | undefined>;
  addNoteToCollection(collectionId: string, noteId: string): Promise<void>;
  removeNoteFromCollection(collectionId: string, noteId: string): Promise<void>;
  updateCollection(id: string, updates: Partial<InsertCollection>): Promise<Collection>;
  deleteCollection(id: string): Promise<void>;

  // Follow methods
  followUser(followerId: string, followingId: string): Promise<void>;
  unfollowUser(followerId: string, followingId: string): Promise<void>;
  isFollowing(followerId: string, followingId: string): Promise<boolean>;
  getUserFollowers(userId: string): Promise<UserProfile[]>;
  getUserFollowing(userId: string): Promise<UserProfile[]>;
}