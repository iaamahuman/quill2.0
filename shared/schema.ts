import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  avatar: text("avatar"),
  bio: text("bio"),
  university: text("university"),
  major: text("major"),
  year: text("year"),
  reputation: integer("reputation").notNull().default(0),
  totalUploads: integer("total_uploads").notNull().default(0),
  totalDownloads: integer("total_downloads").notNull().default(0),
  lastLoginAt: integer("last_login_at"), // SQLite timestamp
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const userLogins = sqliteTable("user_logins", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id).notNull(),
  loginAt: integer("login_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  deviceId: text("device_id"),
  success: integer("success").notNull().default(1),
  failureReason: text("failure_reason"),
});

export const userSessions = sqliteTable("user_sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id).notNull(),
  token: text("token").notNull(),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  expiresAt: integer("expires_at").notNull(),
  lastActivityAt: integer("last_activity_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  deviceId: text("device_id"),
  isActive: integer("is_active").notNull().default(1),
});

export const notes = sqliteTable("notes", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  subject: text("subject").notNull(),
  tags: text("tags"), // Store as JSON string
  course: text("course"),
  professor: text("professor"),
  semester: text("semester"),
  fileType: text("file_type").notNull(),
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  cloudinaryUrl: text("cloudinary_url"),
  thumbnailPath: text("thumbnail_path"),
  uploaderId: text("uploader_id").references(() => users.id).notNull(),
  downloads: integer("downloads").notNull().default(0),
  views: integer("views").notNull().default(0),
  rating: real("rating").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  isFeatured: integer("is_featured").notNull().default(0),
  isPublic: integer("is_public").notNull().default(1),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const ratings = sqliteTable("ratings", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id).notNull(),
  userId: text("user_id").references(() => users.id).notNull(),
  rating: integer("rating").notNull(),
  review: text("review"),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Comments table needs to be declared first to allow self-referencing
type CommentsTable = typeof comments;

export const comments = sqliteTable("comments", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id).notNull(),
  userId: text("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  parentId: text("parent_id"),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const bookmarks = sqliteTable("bookmarks", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id).notNull(),
  userId: text("user_id").references(() => users.id).notNull(),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const likes = sqliteTable("likes", {
  id: text("id").primaryKey(),
  noteId: text("note_id").references(() => notes.id).notNull(),
  userId: text("user_id").references(() => users.id).notNull(),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const follows = sqliteTable("follows", {
  id: text("id").primaryKey(),
  followerId: text("follower_id").references(() => users.id).notNull(),
  followingId: text("following_id").references(() => users.id).notNull(),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const collections = sqliteTable("collections", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  userId: text("user_id").references(() => users.id).notNull(),
  isPublic: integer("is_public").notNull().default(0),
  createdAt: integer("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const collectionNotes = sqliteTable("collection_notes", {
  id: text("id").primaryKey(),
  collectionId: text("collection_id").references(() => collections.id).notNull(),
  noteId: text("note_id").references(() => notes.id).notNull(),
  addedAt: integer("added_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  reputation: true,
  totalUploads: true,
  totalDownloads: true,
});

export const insertNoteSchema = createInsertSchema(notes).omit({
  id: true,
  createdAt: true,
  downloads: true,
  views: true,
  rating: true,
  ratingCount: true,
  isFeatured: true,
});

export const insertRatingSchema = createInsertSchema(ratings).omit({
  id: true,
  createdAt: true,
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
});

export const insertBookmarkSchema = createInsertSchema(bookmarks).omit({
  id: true,
  createdAt: true,
});

export const insertLikeSchema = createInsertSchema(likes).omit({
  id: true,
  createdAt: true,
});

export const insertFollowSchema = createInsertSchema(follows).omit({
  id: true,
  createdAt: true,
});

export const insertCollectionSchema = createInsertSchema(collections).omit({
  id: true,
  createdAt: true,
});

export const insertCollectionNoteSchema = createInsertSchema(collectionNotes).omit({
  id: true,
  addedAt: true,
});

// Basic types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type UserLogin = typeof userLogins.$inferSelect;
export type InsertUserLogin = z.infer<typeof insertUserLoginSchema>;

export type UserSession = typeof userSessions.$inferSelect;
export type InsertUserSession = z.infer<typeof insertUserSessionSchema>;

// Add schema for user logins and sessions
export const insertUserLoginSchema = createInsertSchema(userLogins).omit({
  id: true,
  loginAt: true,
});

export const insertUserSessionSchema = createInsertSchema(userSessions).omit({
  id: true,
  createdAt: true,
  lastActivityAt: true,
});
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Note = typeof notes.$inferSelect;
export type NoteWithCloudinary = Note & { cloudinaryUrl?: string };
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratings.$inferSelect;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type Bookmark = typeof bookmarks.$inferSelect;
export type InsertLike = z.infer<typeof insertLikeSchema>;
export type Like = typeof likes.$inferSelect;
export type InsertFollow = z.infer<typeof insertFollowSchema>;
export type Follow = typeof follows.$inferSelect;
export type InsertCollection = z.infer<typeof insertCollectionSchema>;
export type Collection = typeof collections.$inferSelect;
export type InsertCollectionNote = z.infer<typeof insertCollectionNoteSchema>;
export type CollectionNote = typeof collectionNotes.$inferSelect;

// Extended types with relationships
export type NoteWithUploader = Omit<Note, 'cloudinaryUrl'> & {
  uploader: {
    username: string;
    id: string;
    avatar?: string;
    reputation: number;
  };
  cloudinaryUrl: string | null;
};

export type NoteWithDetails = NoteWithUploader & {
  commentsCount: number;
  isBookmarked?: boolean;
  userRating?: number;
  likesCount?: number;
  isLiked?: boolean;
};

export type CommentWithUser = Comment & {
  user: {
    username: string;
    avatar?: string;
    id: string;
  };
  replies?: CommentWithUser[];
};

export type RatingWithUser = Rating & {
  user: {
    username: string;
    avatar?: string;
    id: string;
  };
};

export type UserProfile = User & {
  followersCount: number;
  followingCount: number;
  notesCount: number;
  isFollowing?: boolean;
  lastLogin?: Date;
  activeSessions: number;
};

export type CollectionWithNotes = Collection & {
  notes: NoteWithUploader[];
  notesCount: number;
};
