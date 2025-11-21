var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/cloudinary.ts
var cloudinary_exports = {};
__export(cloudinary_exports, {
  uploadFileToCloudinary: () => uploadFileToCloudinary
});
import { v2 as cloudinary } from "cloudinary";
async function uploadFileToCloudinary(localFilePath, folder = "uploads") {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      localFilePath,
      { folder },
      (error, result) => {
        if (error) return reject(error);
        if (result && result.secure_url) {
          resolve(result.secure_url);
        } else {
          reject(new Error("Upload failed: No secure_url returned"));
        }
      }
    );
  });
}
var init_cloudinary = __esm({
  "server/cloudinary.ts"() {
    "use strict";
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
  }
});

// server/index.ts
import "dotenv/config";
import express2 from "express";
import session from "express-session";
import MemoryStore from "memorystore";
import { Server } from "http";

// server/routes.ts
import { createServer } from "http";
import multer from "multer";
import fs from "fs";
import bcrypt from "bcryptjs";

// server/storage.ts
import { randomUUID } from "crypto";
var usersMap = /* @__PURE__ */ new Map();
var notesMap = /* @__PURE__ */ new Map();
var InMemoryStorage = class {
  async getFeaturedNotes() {
    return this.getAllNotes();
  }
  async getRecentNotes() {
    return this.getAllNotes();
  }
  async getNoteWithDetails(id, userId) {
    return this.getNoteWithUploader(id);
  }
  async getUser(id) {
    return usersMap.get(id);
  }
  async getUserByUsername(username) {
    for (const user of usersMap.values()) {
      if (user.username === username) return user;
    }
    return void 0;
  }
  async getUserByEmail(email) {
    for (const user of usersMap.values()) {
      if (user.email === email) return user;
    }
    return void 0;
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = {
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
      createdAt: /* @__PURE__ */ new Date()
    };
    usersMap.set(id, user);
    return user;
  }
  async updateUserProfile(id, updates) {
    const user = await this.getUser(id);
    if (!user) throw new Error("User not found");
    Object.assign(user, updates);
    usersMap.set(id, user);
    return user;
  }
  async getUserProfile(id) {
    const user = await this.getUser(id);
    if (!user) return void 0;
    return {
      ...user,
      followersCount: 0,
      followingCount: 0,
      notesCount: 0,
      isFollowing: false
    };
  }
  async getNote(id) {
    return notesMap.get(id);
  }
  async getNoteWithUploader(id) {
    const note = notesMap.get(id);
    if (!note) return void 0;
    const uploader = usersMap.get(note.uploaderId);
    return {
      ...note,
      uploader: uploader ? {
        id: uploader.id,
        username: uploader.username,
        avatar: uploader.avatar ?? void 0,
        reputation: uploader.reputation
      } : {
        id: note.uploaderId,
        username: "Unknown",
        avatar: void 0,
        reputation: 0
      },
      cloudinaryUrl: note.cloudinaryUrl ?? void 0
    };
  }
  async getAllNotes() {
    return Array.from(notesMap.values()).map((note) => {
      const uploader = usersMap.get(note.uploaderId);
      return {
        ...note,
        uploader: uploader ? {
          id: uploader.id,
          username: uploader.username,
          avatar: uploader.avatar ?? void 0,
          reputation: uploader.reputation
        } : {
          id: note.uploaderId,
          username: "Unknown",
          avatar: void 0,
          reputation: 0
        },
        cloudinaryUrl: note.cloudinaryUrl ?? void 0
      };
    });
  }
  async getNotesByUser(userId) {
    return [];
  }
  async searchNotes(query) {
    return [];
  }
  async createNote(insertNote) {
    const id = randomUUID();
    const note = {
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
      // @ts-ignore: allow cloudinaryUrl for in-memory
      cloudinaryUrl: insertNote.cloudinaryUrl ?? void 0,
      thumbnailPath: insertNote.thumbnailPath ?? null,
      uploaderId: insertNote.uploaderId,
      downloads: 0,
      views: 0,
      rating: "0",
      ratingCount: 0,
      isFeatured: false,
      isPublic: insertNote.isPublic ?? true,
      createdAt: /* @__PURE__ */ new Date()
    };
    notesMap.set(id, note);
    return note;
  }
  async updateNote(id, updates) {
    return {
      id,
      ...updates,
      downloads: 0,
      views: 0,
      rating: "0",
      ratingCount: 0,
      isFeatured: false,
      isPublic: true,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async incrementDownloads(id) {
    return;
  }
  async incrementViews(id) {
    return;
  }
  async createRating(insertRating) {
    return {
      id: "",
      noteId: insertRating.noteId,
      userId: insertRating.userId,
      rating: insertRating.rating,
      review: insertRating.review ?? null,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async getUserRating(noteId, userId) {
    return void 0;
  }
  async getNoteRatings(noteId) {
    return [];
  }
  async updateRating(id, rating, review) {
    return {
      id,
      noteId: "",
      userId: "",
      rating,
      review: review ?? null,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async createComment(insertComment) {
    return {
      id: "",
      noteId: insertComment.noteId,
      userId: insertComment.userId,
      content: insertComment.content,
      parentId: insertComment.parentId ?? null,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async getNoteComments(noteId) {
    return [];
  }
  async getCommentReplies(parentId) {
    return [];
  }
  async updateComment(id, content) {
    return {
      id,
      noteId: "",
      userId: "",
      content,
      parentId: null,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async deleteComment(id) {
    return;
  }
  async createBookmark(insertBookmark) {
    return {
      id: "",
      noteId: insertBookmark.noteId,
      userId: insertBookmark.userId,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async removeBookmark(noteId, userId) {
    return;
  }
  async getUserBookmarks(userId) {
    return [];
  }
  async isBookmarked(noteId, userId) {
    return false;
  }
  async createCollection(insertCollection) {
    return {
      id: "",
      name: insertCollection.name,
      description: insertCollection.description ?? null,
      userId: insertCollection.userId,
      isPublic: insertCollection.isPublic ?? false,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async getUserCollections(userId) {
    return [];
  }
  async getCollection(id) {
    return void 0;
  }
  async addNoteToCollection(collectionId, noteId) {
    return;
  }
  async removeNoteFromCollection(collectionId, noteId) {
    return;
  }
  async updateCollection(id, updates) {
    return {
      id,
      name: "",
      description: null,
      userId: "",
      isPublic: false,
      createdAt: /* @__PURE__ */ new Date()
    };
  }
  async deleteCollection(id) {
    return;
  }
  async followUser(followerId, followingId) {
    return;
  }
  async unfollowUser(followerId, followingId) {
    return;
  }
  async isFollowing(followerId, followingId) {
    return false;
  }
  async getUserFollowers(userId) {
    return [];
  }
  async getUserFollowing(userId) {
    return [];
  }
};
var storage = new InMemoryStorage();

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  avatar: text("avatar"),
  bio: text("bio"),
  university: text("university"),
  major: text("major"),
  year: text("year"),
  reputation: integer("reputation").default(0).notNull(),
  totalUploads: integer("total_uploads").default(0).notNull(),
  totalDownloads: integer("total_downloads").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var notes = pgTable("notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  subject: text("subject").notNull(),
  tags: text("tags").array(),
  course: text("course"),
  professor: text("professor"),
  semester: text("semester"),
  fileType: text("file_type").notNull(),
  // 'pdf', 'image', 'text'
  fileName: text("file_name").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  thumbnailPath: text("thumbnail_path"),
  uploaderId: varchar("uploader_id").references(() => users.id).notNull(),
  downloads: integer("downloads").default(0).notNull(),
  views: integer("views").default(0).notNull(),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("0.00"),
  ratingCount: integer("rating_count").default(0).notNull(),
  isFeatured: boolean("is_featured").default(false).notNull(),
  isPublic: boolean("is_public").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var ratings = pgTable("ratings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteId: varchar("note_id").references(() => notes.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  rating: integer("rating").notNull(),
  // 1-5 stars
  review: text("review"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteId: varchar("note_id").references(() => notes.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  parentId: varchar("parent_id"),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var bookmarks = pgTable("bookmarks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  noteId: varchar("note_id").references(() => notes.id).notNull(),
  userId: varchar("user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var follows = pgTable("follows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  followerId: varchar("follower_id").references(() => users.id).notNull(),
  followingId: varchar("following_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var collections = pgTable("collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  userId: varchar("user_id").references(() => users.id).notNull(),
  isPublic: boolean("is_public").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var collectionNotes = pgTable("collection_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  collectionId: varchar("collection_id").references(() => collections.id).notNull(),
  noteId: varchar("note_id").references(() => notes.id).notNull(),
  addedAt: timestamp("added_at").defaultNow().notNull()
});
var insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  reputation: true,
  totalUploads: true,
  totalDownloads: true
});
var insertNoteSchema = createInsertSchema(notes).omit({
  id: true,
  createdAt: true,
  downloads: true,
  views: true,
  rating: true,
  ratingCount: true,
  isFeatured: true
});
var insertRatingSchema = createInsertSchema(ratings).omit({
  id: true,
  createdAt: true
});
var insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true
});
var insertBookmarkSchema = createInsertSchema(bookmarks).omit({
  id: true,
  createdAt: true
});
var insertFollowSchema = createInsertSchema(follows).omit({
  id: true,
  createdAt: true
});
var insertCollectionSchema = createInsertSchema(collections).omit({
  id: true,
  createdAt: true
});
var insertCollectionNoteSchema = createInsertSchema(collectionNotes).omit({
  id: true,
  addedAt: true
});

// server/routes.ts
var upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|txt|md|doc|docx|ppt|pptx/;
    const extname = allowedTypes.test((file.originalname || "").toLowerCase());
    const allowedMimeTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
      "text/plain",
      "text/markdown",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ];
    const mimetypeValid = allowedMimeTypes.includes(file.mimetype) || file.mimetype.startsWith("text/");
    if (mimetypeValid && extname) {
      return cb(null, true);
    } else {
      cb(new Error("Supported file types: PDF, Images (JPG, PNG, GIF, WebP), Text (TXT, MD), Documents (DOC, DOCX), Presentations (PPT, PPTX)"));
    }
  },
  limits: {
    fileSize: 25 * 1024 * 1024
    // 25MB limit
  }
});
async function registerRoutes(app2) {
  const httpServer = createServer(app2);
  app2.get("/api/db/check", async (req, res) => {
    try {
      const result = await storage.getAllNotes();
      res.json({ connected: true, notesCount: result.length });
    } catch (err) {
      res.status(500).json({ connected: false, error: err.message });
    }
  });
  app2.get("/api/platform/stats", async (req, res) => {
    try {
      const allNotes = await storage.getAllNotes();
      let activeStudentsCount = 0;
      const users2 = Array.from(storage.users?.values() || []);
      activeStudentsCount = users2.length;
      const uniqueSubjects = new Set(allNotes.filter((note) => note?.subject).map((note) => note.subject));
      const subjectsCount = uniqueSubjects.size;
      const uniqueUniversities = new Set(
        users2.filter((user) => user?.university).map((user) => user.university)
      );
      const universitiesCount = uniqueUniversities.size;
      res.json({
        notesShared: allNotes.length || 0,
        activeStudents: activeStudentsCount,
        subjects: subjectsCount,
        universities: universitiesCount
      });
    } catch (error) {
      console.error("Error fetching platform stats:", error);
      res.status(500).json({ message: "Failed to fetch platform statistics" });
    }
  });
  app2.post("/api/auth/signup", async (req, res) => {
    try {
      const { username, email, password, university, major, year } = req.body;
      const userData = {
        username,
        email,
        password,
        university: university || void 0,
        major: major || void 0,
        year: year || void 0
      };
      const validatedData = insertUserSchema.parse(userData);
      const existingUserByEmail = await storage.getUserByEmail(validatedData.email);
      if (existingUserByEmail) {
        return res.status(400).json({ message: "User with this email already exists" });
      }
      const existingUserByUsername = await storage.getUserByUsername(validatedData.username);
      if (existingUserByUsername) {
        return res.status(400).json({ message: "Username already taken" });
      }
      const hashedPassword = await bcrypt.hash(validatedData.password, 12);
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword
      });
      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar || void 0
      };
      const { password: _, ...userResponse } = user;
      res.status(201).json({
        message: "User created successfully",
        user: userResponse
      });
    } catch (error) {
      console.error("Signup error:", error);
      if (error instanceof Error && error.message.includes("validation")) {
        return res.status(400).json({ message: "Invalid input data" });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });
  app2.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }
      req.session.userId = user.id;
      req.session.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar || void 0
      };
      const { password: _, ...userResponse } = user;
      res.json({
        message: "Login successful",
        user: userResponse
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
  app2.post("/api/auth/logout", async (req, res) => {
    try {
      req.session.destroy((err) => {
        if (err) {
          console.error("Session destroy error:", err);
          return res.status(500).json({ message: "Logout failed" });
        }
        res.clearCookie("quill.sid");
        res.json({ message: "Logout successful" });
      });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });
  app2.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session.userId || !req.session.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        req.session.destroy(() => {
        });
        return res.status(401).json({ message: "User not found" });
      }
      const { password: _, ...userResponse } = user;
      res.json({
        user: userResponse
      });
    } catch (error) {
      console.error("Me endpoint error:", error);
      res.status(500).json({ message: "Failed to get user info" });
    }
  });
  const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };
  app2.get("/api/notes", async (req, res) => {
    try {
      const {
        search,
        subject,
        fileType,
        professor,
        course,
        semester,
        minRating,
        sortBy,
        tags,
        page = "1",
        limit = "20",
        dateFrom,
        dateTo
      } = req.query;
      let notes2 = await storage.getAllNotes();
      if (search && typeof search === "string") {
        const searchTerm = search.toLowerCase();
        notes2 = notes2.filter(
          (note) => note.title.toLowerCase().includes(searchTerm) || note.description?.toLowerCase().includes(searchTerm) || note.subject.toLowerCase().includes(searchTerm) || note.course?.toLowerCase().includes(searchTerm) || note.professor?.toLowerCase().includes(searchTerm) || note.tags && note.tags.some((tag) => tag.toLowerCase().includes(searchTerm))
        );
      }
      if (subject && typeof subject === "string" && subject !== "All Subjects") {
        const subjectArray = subject.split(",").map((s) => s.trim());
        notes2 = notes2.filter((note) => subjectArray.includes(note.subject));
      }
      if (fileType && typeof fileType === "string" && fileType !== "All Types") {
        const typeMap = {
          "PDF": "pdf",
          "Image": "image",
          "Document": "text",
          "Presentation": "pdf",
          "Text": "text"
        };
        const mappedType = typeMap[fileType];
        if (mappedType) {
          notes2 = notes2.filter((note) => note.fileType === mappedType);
        }
      }
      if (professor && typeof professor === "string") {
        notes2 = notes2.filter(
          (note) => note.professor?.toLowerCase().includes(professor.toLowerCase())
        );
      }
      if (course && typeof course === "string") {
        notes2 = notes2.filter(
          (note) => note.course?.toLowerCase().includes(course.toLowerCase())
        );
      }
      if (semester && typeof semester === "string" && semester !== "All Semesters") {
        notes2 = notes2.filter((note) => note.semester === semester);
      }
      if (minRating && typeof minRating === "string") {
        const minRatingNum = parseFloat(minRating);
        notes2 = notes2.filter((note) => parseFloat(note.rating || "0") >= minRatingNum);
      }
      if (tags && typeof tags === "string") {
        const tagArray = tags.split(",").map((tag) => tag.trim().toLowerCase());
        notes2 = notes2.filter(
          (note) => note.tags && tagArray.some(
            (tag) => note.tags.some((noteTag) => noteTag.toLowerCase().includes(tag))
          )
        );
      }
      if (dateFrom && typeof dateFrom === "string") {
        const fromDate = new Date(dateFrom);
        notes2 = notes2.filter((note) => new Date(note.createdAt) >= fromDate);
      }
      if (dateTo && typeof dateTo === "string") {
        const toDate = new Date(dateTo);
        notes2 = notes2.filter((note) => new Date(note.createdAt) <= toDate);
      }
      if (sortBy && typeof sortBy === "string") {
        switch (sortBy) {
          case "date":
            notes2.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            break;
          case "rating":
            notes2.sort((a, b) => parseFloat(b.rating || "0") - parseFloat(a.rating || "0"));
            break;
          case "downloads":
            notes2.sort((a, b) => b.downloads - a.downloads);
            break;
          case "views":
            notes2.sort((a, b) => b.views - a.views);
            break;
          default:
            break;
        }
      }
      let pageNum = Math.max(1, parseInt(page) || 1);
      let limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      if (startIndex >= notes2.length) {
        pageNum = Math.ceil(notes2.length / limitNum) || 1;
        const newStartIndex = (pageNum - 1) * limitNum;
        const paginatedNotes2 = notes2.slice(newStartIndex, newStartIndex + limitNum);
        return res.json({
          notes: paginatedNotes2,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total: notes2.length,
            totalPages: Math.ceil(notes2.length / limitNum)
          }
        });
      }
      const paginatedNotes = notes2.slice(startIndex, endIndex);
      res.json({
        notes: paginatedNotes,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: notes2.length,
          totalPages: Math.ceil(notes2.length / limitNum)
        }
      });
    } catch (error) {
      console.error("Error fetching notes:", error);
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });
  app2.get("/api/search/suggestions", async (req, res) => {
    try {
      const { query } = req.query;
      if (!query || typeof query !== "string") {
        return res.status(400).json({ message: "Search query is required" });
      }
      if (query.length < 2) {
        return res.json({ suggestions: [] });
      }
      const allNotes = await storage.getAllNotes();
      const suggestions = /* @__PURE__ */ new Set();
      allNotes.forEach((note) => {
        const searchTerm = query.toLowerCase();
        if (note.title.toLowerCase().includes(searchTerm)) {
          suggestions.add(note.title);
        }
        if (note.subject.toLowerCase().includes(searchTerm)) {
          suggestions.add(note.subject);
        }
        if (note.course && note.course.toLowerCase().includes(searchTerm)) {
          suggestions.add(note.course);
        }
        if (note.professor && note.professor.toLowerCase().includes(searchTerm)) {
          suggestions.add(note.professor);
        }
        if (note.tags) {
          note.tags.forEach((tag) => {
            if (tag.toLowerCase().includes(searchTerm)) {
              suggestions.add(tag);
            }
          });
        }
      });
      res.json(Array.from(suggestions).slice(0, 8));
    } catch (error) {
      console.error("Error fetching search suggestions:", error);
      res.status(500).json({ message: "Failed to fetch suggestions" });
    }
  });
  app2.get("/api/notes/featured", async (req, res) => {
    try {
      const notes2 = await storage.getFeaturedNotes();
      res.json(notes2);
    } catch (error) {
      console.error("Error fetching featured notes:", error);
      res.status(500).json({ message: "Failed to fetch featured notes" });
    }
  });
  app2.get("/api/notes/trending", async (req, res) => {
    try {
      const allNotes = await storage.getAllNotes();
      const trendingNotes = allNotes.map((note) => ({
        ...note,
        trendingScore: note.downloads * 2 + note.views + parseFloat(note.rating || "0") * 10
      })).sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 12);
      res.json(trendingNotes);
    } catch (error) {
      console.error("Error fetching trending notes:", error);
      res.status(500).json({ message: "Failed to fetch trending notes" });
    }
  });
  app2.get("/api/notes/recommendations", async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }
      const userNotes = await storage.getNotesByUser(userId);
      const allNotes = await storage.getAllNotes();
      const userSubjects = Array.from(new Set(userNotes.map((note) => note.subject)));
      const userTags = Array.from(new Set(userNotes.flatMap((note) => note.tags || [])));
      const recommendations = allNotes.filter((note) => note.uploaderId !== userId).map((note) => {
        let score = 0;
        if (userSubjects.includes(note.subject)) {
          score += 10;
        }
        const noteTagsLower = (note.tags || []).map((tag) => tag.toLowerCase());
        const userTagsLower = userTags.map((tag) => tag.toLowerCase());
        const tagMatches = noteTagsLower.filter(
          (tag) => userTagsLower.some((userTag) => userTag.includes(tag) || tag.includes(userTag))
        ).length;
        score += tagMatches * 5;
        score += parseFloat(note.rating || "0") * 2;
        score += Math.log(note.downloads + 1) + Math.log(note.views + 1);
        return { ...note, recommendationScore: score };
      }).filter((note) => note.recommendationScore > 0).sort((a, b) => b.recommendationScore - a.recommendationScore).slice(0, 15);
      res.json(recommendations);
    } catch (error) {
      console.error("Error fetching recommendations:", error);
      res.status(500).json({ message: "Failed to fetch recommendations" });
    }
  });
  app2.get("/api/notes/:id/related", async (req, res) => {
    try {
      const noteId = req.params.id;
      const currentNote = await storage.getNote(noteId);
      if (!currentNote) {
        return res.status(404).json({ message: "Note not found" });
      }
      const allNotes = await storage.getAllNotes();
      const relatedNotes = allNotes.filter((note) => note.id !== noteId).map((note) => {
        let similarity = 0;
        if (note.subject === currentNote.subject) similarity += 5;
        if (note.course && currentNote.course && note.course === currentNote.course) similarity += 8;
        if (note.professor && currentNote.professor && note.professor === currentNote.professor) similarity += 6;
        if (note.tags && currentNote.tags) {
          const noteTagsLower = note.tags.map((tag) => tag.toLowerCase());
          const currentTagsLower = currentNote.tags.map((tag) => tag.toLowerCase());
          const commonTags = noteTagsLower.filter((tag) => currentTagsLower.includes(tag)).length;
          similarity += commonTags * 3;
        }
        const noteTitleWords = note.title.toLowerCase().split(" ");
        const currentTitleWords = currentNote.title.toLowerCase().split(" ");
        const commonWords = noteTitleWords.filter(
          (word) => word.length > 3 && currentTitleWords.includes(word)
        ).length;
        similarity += commonWords * 2;
        return { ...note, similarity };
      }).filter((note) => note.similarity > 0).sort((a, b) => b.similarity - a.similarity).slice(0, 6);
      res.json(relatedNotes);
    } catch (error) {
      console.error("Error fetching related notes:", error);
      res.status(500).json({ message: "Failed to fetch related notes" });
    }
  });
  app2.get("/api/notes/recent", async (req, res) => {
    try {
      const notes2 = await storage.getRecentNotes();
      res.json(notes2);
    } catch (error) {
      console.error("Error fetching recent notes:", error);
      res.status(500).json({ message: "Failed to fetch recent notes" });
    }
  });
  app2.get("/api/notes/:id", async (req, res) => {
    try {
      const note = await storage.getNoteWithUploader(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      res.json(note);
    } catch (error) {
      console.error("Error fetching note:", error);
      res.status(500).json({ message: "Failed to fetch note" });
    }
  });
  app2.post("/api/notes", requireAuth, (req, res) => {
    upload.single("file")(req, res, async (err) => {
      if (err) {
        return res.status(400).json({
          message: err.message || "File upload failed",
          error: err instanceof Error ? err.message : "Unknown error"
        });
      }
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      try {
        const { title, description, subject } = req.body;
        if (!title || !subject) {
          return res.status(400).json({ message: "Title and subject are required" });
        }
        let fileType = "text";
        const ext = (req.file.originalname || "").toLowerCase().split(".").pop() || "";
        if (ext === "pdf") {
          fileType = "pdf";
        } else if (["jpg", "jpeg", "png", "gif"].includes(ext)) {
          fileType = "image";
        }
        let cloudinaryUrl = null;
        try {
          const { uploadFileToCloudinary: uploadFileToCloudinary2 } = await Promise.resolve().then(() => (init_cloudinary(), cloudinary_exports));
          const tmp = await import("tmp");
          let tmpFile = tmp.default.fileSync({ postfix: "." + ext });
          try {
            fs.writeFileSync(tmpFile.name, req.file.buffer);
            cloudinaryUrl = await uploadFileToCloudinary2(tmpFile.name);
          } finally {
            tmpFile.removeCallback();
          }
        } catch (cloudErr) {
          console.error("Cloudinary upload failed:", cloudErr);
          return res.status(500).json({ message: "Cloudinary upload failed", error: cloudErr instanceof Error ? cloudErr.message : cloudErr });
        }
        if (!cloudinaryUrl) {
          return res.status(500).json({ message: "Cloudinary upload did not return a URL" });
        }
        const noteData = {
          title,
          description: description || null,
          subject,
          fileType,
          fileName: req.file.originalname,
          fileSize: req.file.size,
          uploaderId: req.session.userId,
          // Use authenticated user
          cloudinaryUrl
        };
        const validatedData = insertNoteSchema.parse({ ...noteData, filePath: cloudinaryUrl });
        const note = await storage.createNote(validatedData);
        res.status(201).json(note);
      } catch (error) {
        console.error("Error uploading note:", error);
        res.status(500).json({ message: "Failed to upload note", error: error instanceof Error ? error.message : error });
      }
    });
  });
  app2.get("/api/notes/:id/download", async (req, res) => {
    try {
      const note = await storage.getNote(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      await storage.incrementDownloads(req.params.id);
      if (note.cloudinaryUrl) {
        return res.redirect(note.cloudinaryUrl);
      }
      return res.status(404).json({ message: "File not found or not stored locally." });
    } catch (error) {
      console.error("Error downloading note:", error);
      res.status(500).json({ message: "Failed to download note" });
    }
  });
  app2.get("/api/notes/:id/details", async (req, res) => {
    try {
      const userId = req.session.userId;
      const noteWithDetails = await storage.getNoteWithDetails(req.params.id, userId);
      if (!noteWithDetails) {
        return res.status(404).json({ message: "Note not found" });
      }
      await storage.incrementViews(req.params.id);
      res.json(noteWithDetails);
    } catch (error) {
      console.error("Error fetching note details:", error);
      res.status(500).json({ message: "Failed to fetch note details" });
    }
  });
  app2.get("/api/notes/:id/comments", async (req, res) => {
    try {
      const comments2 = await storage.getNoteComments(req.params.id);
      res.json(comments2);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });
  app2.post("/api/comments", requireAuth, async (req, res) => {
    try {
      const { noteId, content, parentId } = req.body;
      if (!noteId || !content) {
        return res.status(400).json({ message: "Note ID and content are required" });
      }
      const comment = await storage.createComment({
        noteId,
        userId: req.session.userId,
        content,
        parentId: parentId || void 0
      });
      res.status(201).json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });
  app2.get("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const profile = await storage.getUserProfile(req.session.userId);
      if (!profile) {
        return res.status(404).json({ message: "User profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });
  app2.get("/api/user/notes", requireAuth, async (req, res) => {
    try {
      const notes2 = await storage.getNotesByUser(req.session.userId);
      res.json(notes2);
    } catch (error) {
      console.error("Error fetching user notes:", error);
      res.status(500).json({ message: "Failed to fetch user notes" });
    }
  });
  app2.get("/api/user/bookmarks", requireAuth, async (req, res) => {
    try {
      const bookmarks2 = await storage.getUserBookmarks(req.session.userId);
      res.json(bookmarks2);
    } catch (error) {
      console.error("Error fetching bookmarks:", error);
      res.status(500).json({ message: "Failed to fetch bookmarks" });
    }
  });
  app2.get("/api/user/stats", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId;
      const userNotes = await storage.getNotesByUser(userId);
      const totalViews = userNotes.reduce((sum, note) => sum + note.views, 0);
      const ratingsSum = userNotes.reduce((sum, note) => sum + parseFloat(note.rating || "0"), 0);
      const avgRating = userNotes.length > 0 ? ratingsSum / userNotes.length : 0;
      const thisMonthUploads = userNotes.filter((note) => {
        const noteDate = new Date(note.createdAt);
        const now = /* @__PURE__ */ new Date();
        return noteDate.getMonth() === now.getMonth() && noteDate.getFullYear() === now.getFullYear();
      }).length;
      const thisMonthDownloads = Math.floor(userNotes.reduce((sum, note) => sum + note.downloads, 0) * 0.1);
      const stats = {
        totalViews,
        avgRating: Number(avgRating.toFixed(1)),
        thisMonthUploads,
        thisMonthDownloads
      };
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });
  app2.post("/api/bookmarks", requireAuth, async (req, res) => {
    try {
      const { noteId } = req.body;
      if (!noteId) {
        return res.status(400).json({ message: "Note ID is required" });
      }
      const note = await storage.getNote(noteId);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      const isBookmarked = await storage.isBookmarked(noteId, req.session.userId);
      if (isBookmarked) {
        return res.status(400).json({ message: "Note already bookmarked" });
      }
      const bookmark = await storage.createBookmark({
        noteId,
        userId: req.session.userId
      });
      res.status(201).json(bookmark);
    } catch (error) {
      console.error("Error creating bookmark:", error);
      res.status(500).json({ message: "Failed to create bookmark" });
    }
  });
  app2.delete("/api/bookmarks/:noteId", requireAuth, async (req, res) => {
    try {
      const note = await storage.getNote(req.params.noteId);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      const isBookmarked = await storage.isBookmarked(req.params.noteId, req.session.userId);
      if (!isBookmarked) {
        return res.status(404).json({ message: "Bookmark not found" });
      }
      await storage.removeBookmark(req.params.noteId, req.session.userId);
      res.json({ message: "Bookmark removed" });
    } catch (error) {
      console.error("Error removing bookmark:", error);
      res.status(500).json({ message: "Failed to remove bookmark" });
    }
  });
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs2 from "fs";
import path2 from "path";
import { fileURLToPath as fileURLToPath2 } from "url";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var __dirname = path.dirname(fileURLToPath(import.meta.url));
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "client", "src"),
      "@shared": path.resolve(__dirname, "shared"),
      "@assets": path.resolve(__dirname, "attached_assets")
    }
  },
  root: path.resolve(__dirname, "client"),
  build: {
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    host: "0.0.0.0",
    port: 5e3,
    allowedHosts: true,
    hmr: {
      port: 5e3
    },
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var __filename = fileURLToPath2(import.meta.url);
var __dirname2 = path2.dirname(__filename);
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    host: "0.0.0.0",
    allowedHosts: "all"
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: {
      ...serverOptions,
      allowedHosts: true
    },
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        __dirname2,
        "..",
        "client",
        "index.html"
      );
      let template = await fs2.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(__dirname2, "public");
  if (!fs2.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET environment variable is required");
}
var MemStore = MemoryStore(session);
app.use(session({
  store: new MemStore({
    checkPeriod: 864e5,
    // prune expired entries every 24h
    stale: false
    // Delete expired sessions
  }),
  name: "quill.sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  // Reset maxAge on each response
  cookie: {
    secure: process.env.NODE_ENV === "production",
    // Only use secure in production
    httpOnly: true,
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60 * 1e3
    // 30 days
  }
}));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  next();
});
app.use(express2.json({ limit: "10mb" }));
app.use(express2.urlencoded({ extended: false, limit: "10mb" }));
app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    Object.keys(req.body).forEach((key) => {
      if (typeof req.body[key] === "string") {
        req.body[key] = req.body[key].replace(/\0/g, "");
      }
    });
  }
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  let server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    console.error(`[${(/* @__PURE__ */ new Date()).toISOString()}] Error: ${message}`, {
      status,
      stack: err.stack
    });
    const responseMessage = process.env.NODE_ENV === "production" ? status === 500 ? "Internal Server Error" : message : message;
    res.status(status).json({
      message: responseMessage,
      ...process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}
    });
  });
  try {
    if (!server) {
      throw new Error("Server must be initialized before setup");
    }
    if (app.get("env") === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }
  } catch (error) {
    console.error("Failed to setup server:", error);
    throw error;
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  const gracefulShutdown = (signal) => {
    log(`Received ${signal}, starting graceful shutdown`);
    server?.close(() => {
      log("HTTP server closed");
      process.exit(0);
    });
    setTimeout(() => {
      log("Could not close connections in time, forcefully shutting down");
      process.exit(1);
    }, 1e4);
  };
  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
  if (server instanceof Server) {
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true
    }, () => {
      log(`Server running in ${process.env.NODE_ENV || "development"} mode on port ${port}`);
    });
  } else {
    throw new Error("Server initialization failed");
  }
})();
