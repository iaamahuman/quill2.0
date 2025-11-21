import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import fs from "fs";
import bcrypt from "bcryptjs";
import { randomUUID, randomBytes } from "crypto";
import { storage } from "./storage";
import { insertNoteSchema, insertUserSchema, type User, type NoteWithUploader } from "@shared/schema";
import { setupRoutes as setupFileRoutes } from "./routes/files";

// Extend Express Request to include session user
declare module 'express-session' {
  interface SessionData {
    userId?: string;
    user?: {
      id: string;
      username: string;
      email: string;
      avatar?: string;
    };
  }
}

// Import config
import { config } from './config';

// Configure multer upload
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter: (req, file, cb) => {
    // Create regex pattern from configured allowed file types
    const allowedTypes = new RegExp(config.upload.allowedFileTypes.join('|'));
    const extname = allowedTypes.test((file.originalname || '').toLowerCase());
    
      // Map file extensions to MIME types
    const mimeTypeMap: { [key: string]: string[] } = {
      jpeg: ['image/jpeg'],
      jpg: ['image/jpeg'],
      png: ['image/png'],
      gif: ['image/gif'],
      webp: ['image/webp'],
      pdf: ['application/pdf'],
      txt: ['text/plain'],
      md: ['text/markdown', 'text/plain'],
      doc: ['application/msword'],
      docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ppt: ['application/vnd.ms-powerpoint'],
      pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      mp4: ['video/mp4'],
      webm: ['video/webm'],
      mov: ['video/quicktime']
    };    // Create array of allowed MIME types from configured extensions
    const allowedMimeTypes = config.upload.allowedFileTypes
      .flatMap(ext => mimeTypeMap[ext] || []);

    const mimetypeValid = allowedMimeTypes.includes(file.mimetype) || file.mimetype.startsWith('text/');
    
    if (mimetypeValid && extname) {
      return cb(null, true);
    } else {
      cb(new Error(`Supported file types: ${config.upload.allowedFileTypes.join(', ').toUpperCase()}`));
    }
  },
  limits: {
    fileSize: parseInt(config.upload.maxFileSize.replace(/MB$/, '')) * 1024 * 1024,
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  // Platform statistics endpoint
  // Signup route
  app.post("/api/auth/signup", async (req, res) => {
    try {
      // Validate input (use insertUserSchema if available)
      const userData = insertUserSchema.parse(req.body);

      // Check if user already exists
      const existing = await storage.getUserByEmail(userData.email);
      if (existing) {
        return res.status(400).json({ message: "Email already registered" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Create user
      const newUser = await storage.createUser({ ...userData, password: hashedPassword });

      // Set session
      req.session.userId = newUser.id;
      req.session.user = {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        avatar: newUser.avatar,
      };

      // Return user (omit password)
      const { password, ...userResponse } = newUser;
      res.status(201).json({ user: userResponse });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ message: "Signup failed" });
    }
  });
    // DB connectivity check endpoint
    app.get("/api/db/check", async (req, res) => {
      try {
        // Try a simple query on the notes table
        const result = await storage.getAllNotes();
        res.json({ connected: true, notesCount: result.length });
      } catch (err) {
        res.status(500).json({ connected: false, error: (err as Error).message });
      }
    });
  app.get("/api/platform/stats", async (req, res) => {
    try {
      const allNotes = await storage.getAllNotes();
      // Count active students (best-effort from in-memory users map)
      const users = Array.from((storage as any).users?.values() || []) as User[];
      const activeStudentsCount = users.length;

      res.json({
        notesCount: allNotes.length,
        activeStudentsCount,
      });
    } catch (error) {
      console.error('Error fetching platform stats:', error);
      res.status(500).json({ message: 'Failed to fetch platform stats' });
    }
  });
  
  app.post("/api/auth/logout", async (req, res) => {
    try {
      // Clear the session
      req.session.destroy((err) => {
        if (err) {
          console.error('Session destroy error:', err);
          return res.status(500).json({ message: "Logout failed" });
        }
        res.clearCookie('quill.sid');
        res.json({ message: "Logout successful" });
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // Get current user session
  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session.userId || !req.session.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      // Optionally refresh user data from storage
      const user = await storage.getUser(req.session.userId);
      if (!user) {
        req.session.destroy(() => {});
        return res.status(401).json({ message: "User not found" });
      }

      const { password: _, ...userResponse } = user;
      res.json({
        user: userResponse,
      });
    } catch (error) {
      console.error('Me endpoint error:', error);
      res.status(500).json({ message: "Failed to get user info" });
    }
  });

  // Authentication middleware
  const requireAuth = (req: Request, res: Response, next: any) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Authentication required" });
    }
    next();
  };

  // Enhanced search endpoint with advanced filtering
  app.get("/api/notes", async (req, res) => {
    try {
      const { 
        search, subject, fileType, professor, course, semester, 
        minRating, sortBy, tags, page = "1", limit = "20", 
        dateFrom, dateTo
      } = req.query;
      let notes = await storage.getAllNotes();

      // Helper parsers
      const parseList = (v: any) => {
        if (!v) return [] as string[];
        if (Array.isArray(v)) return v.map(String).map(s => s.trim()).filter(Boolean);
        if (typeof v === 'string') return v.split(',').map(s => s.trim()).filter(Boolean);
        return [] as string[];
      };

      const toStr = (v: any) => (v == null ? undefined : String(v));

      // Apply search
      if (search && typeof search === 'string' && search.trim().length > 0) {
        const searchTerm = search.toLowerCase().trim();
        notes = notes.filter(note => {
          const tagsArr = note.tags ? (Array.isArray(note.tags) ? note.tags : (() => { try { return JSON.parse(note.tags); } catch { return []; } })()) : [];
          return (
            (note.title && note.title.toLowerCase().includes(searchTerm)) ||
            (note.description && note.description.toLowerCase().includes(searchTerm)) ||
            (note.subject && note.subject.toLowerCase().includes(searchTerm)) ||
            (note.course && note.course.toLowerCase().includes(searchTerm)) ||
            (note.professor && note.professor.toLowerCase().includes(searchTerm)) ||
            tagsArr.some((t: string) => t && t.toLowerCase().includes(searchTerm))
          );
        });
      }

      // Subjects (supports comma-separated list)
      const subjectList = parseList(subject);
      if (subjectList.length > 0) {
        const lowSubjects = subjectList.map(s => s.toLowerCase());
        notes = notes.filter(note => note.subject && lowSubjects.includes(note.subject.toLowerCase()));
      }

      // File type mapping (UI values -> internal)
      if (fileType && typeof fileType === 'string' && fileType !== 'All Types') {
        const ft = fileType.toLowerCase();
        const typeMap: { [key: string]: string } = {
          'pdf': 'pdf',
          'image': 'image',
          'document': 'text',
          'presentation': 'pdf',
          'text': 'text',
        };
        const mapped = typeMap[ft] || ft;
        notes = notes.filter(note => note.fileType === mapped);
      }

      if (professor && typeof professor === 'string' && professor.trim().length > 0) {
        const prof = professor.toLowerCase();
        notes = notes.filter(note => note.professor && note.professor.toLowerCase().includes(prof));
      }

      if (course && typeof course === 'string' && course.trim().length > 0) {
        const c = course.toLowerCase();
        notes = notes.filter(note => note.course && note.course.toLowerCase().includes(c));
      }

      if (semester && typeof semester === 'string' && semester !== 'All Semesters') {
        const semList = parseList(semester);
        if (semList.length > 0) {
          const lowSem = semList.map(s => s.toLowerCase());
          notes = notes.filter(note => note.semester && lowSem.includes(note.semester.toLowerCase()));
        }
      }

      if (minRating) {
        const minR = parseFloat(toStr(minRating) || '0');
        if (!isNaN(minR) && minR > 0) {
          notes = notes.filter(note => (note.rating || 0) >= minR);
        }
      }

      // Tags (supports comma-separated list)
      const tagList = parseList(tags).map(t => t.toLowerCase());
      if (tagList.length > 0) {
        notes = notes.filter(note => {
          const tagsArr: string[] = note.tags ? (Array.isArray(note.tags) ? note.tags : (() => { try { return JSON.parse(note.tags); } catch { return []; } })()) : [];
          const lowNoteTags = tagsArr.map(t => String(t).toLowerCase());
          return tagList.some(t => lowNoteTags.some(nt => nt.includes(t)));
        });
      }

      // Date range filter
      if (dateFrom && typeof dateFrom === 'string') {
        const fromDate = new Date(dateFrom);
        if (!isNaN(fromDate.getTime())) {
          notes = notes.filter(note => new Date(note.createdAt) >= fromDate);
        }
      }
      if (dateTo && typeof dateTo === 'string') {
        const toDate = new Date(dateTo);
        if (!isNaN(toDate.getTime())) {
          notes = notes.filter(note => new Date(note.createdAt) <= toDate);
        }
      }

      // Apply sorting (support optional sortOrder param)
      const sortOrder = (req.query.sortOrder && String(req.query.sortOrder).toLowerCase() === 'asc') ? 'asc' : 'desc';
      if (sortBy && typeof sortBy === 'string') {
        switch (sortBy) {
          case 'date':
            notes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            break;
          case 'rating':
            notes.sort((a, b) => b.rating - a.rating);
            break;
          case 'downloads':
            notes.sort((a, b) => b.downloads - a.downloads);
            break;
          case 'views':
            notes.sort((a, b) => b.views - a.views);
            break;
          case 'likes':
            notes.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
            break;
          case 'title':
            notes.sort((a, b) => a.title.localeCompare(b.title));
            break;
          default:
            break;
        }

        if (sortOrder === 'asc') notes.reverse();
      }
      
      // Pagination
      // Validate and limit pagination parameters
      let pageNum = Math.max(1, parseInt(page as string) || 1);
      let limitNum = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      
      // Ensure we don't exceed array bounds
      if (startIndex >= notes.length) {
        pageNum = Math.ceil(notes.length / limitNum) || 1;
        const newStartIndex = (pageNum - 1) * limitNum;
        const paginatedNotes = notes.slice(newStartIndex, newStartIndex + limitNum);
        return res.json({
          notes: paginatedNotes,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total: notes.length,
            totalPages: Math.ceil(notes.length / limitNum)
          }
        });
      }
      
      const paginatedNotes = notes.slice(startIndex, endIndex);
      
      res.json({
        notes: paginatedNotes,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: notes.length,
          totalPages: Math.ceil(notes.length / limitNum)
        }
      });
    } catch (error) {
      console.error('Error fetching notes:', error);
      res.status(500).json({ message: "Failed to fetch notes" });
    }
  });

  // Search suggestions endpoint
  app.get("/api/search/suggestions", async (req, res) => {
    try {
      const { query } = req.query;
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }
      
      if (query.length < 2) {
        return res.json({ suggestions: [] });
      }
      
      const allNotes = await storage.getAllNotes();
      const suggestions = new Set<string>();
      
      // Add matching titles, subjects, courses, and professors
      allNotes.forEach(note => {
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
          JSON.parse(note.tags).forEach((tag: string) => {
            if (tag.toLowerCase().includes(searchTerm)) {
              suggestions.add(tag);
            }
          });
        }
      });
      
      res.json(Array.from(suggestions).slice(0, 8));
    } catch (error) {
      console.error('Error fetching search suggestions:', error);
      res.status(500).json({ message: "Failed to fetch suggestions" });
    }
  });

  // Get featured notes
  app.get("/api/notes/featured", async (req, res) => {
    try {
      const notes = await storage.getFeaturedNotes();
      res.json(notes);
    } catch (error) {
      console.error('Error fetching featured notes:', error);
      res.status(500).json({ message: "Failed to fetch featured notes" });
    }
  });

  // Get trending notes (most downloaded/viewed in the last week)
  app.get("/api/notes/trending", async (req, res) => {
    try {
      const allNotes = await storage.getAllNotes();
      
      // Calculate trending score based on recent activity
      const trendingNotes = allNotes
        .map(note => ({
          ...note,
          trendingScore: (note.downloads * 2) + note.views + (note.rating * 10)
        }))
        .sort((a, b) => b.trendingScore - a.trendingScore)
        .slice(0, 12);
      
      res.json(trendingNotes);
    } catch (error) {
      console.error('Error fetching trending notes:', error);
      res.status(500).json({ message: "Failed to fetch trending notes" });
    }
  });

  // Get personalized recommendations
  app.get("/api/notes/recommendations", async (req, res) => {
    try {
      const userId = req.session.userId;
      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }
      
      const userNotes = await storage.getNotesByUser(userId);
      const allNotes = await storage.getAllNotes();
      
      // Get user's subjects and interests
      const userSubjects = Array.from(new Set(userNotes.map(note => note.subject)));
      const userTags = Array.from(new Set(userNotes.flatMap(note => note.tags || [])));
      
      // Filter out user's own notes and get recommendations
      const recommendations = allNotes
        .filter(note => note.uploaderId !== userId)
        .map(note => {
          let score = 0;
          
          // Score based on subject match
          if (userSubjects.includes(note.subject)) {
            score += 10;
          }
          
          // Score based on tag similarity
          const noteTagsLower = note.tags ? JSON.parse(note.tags).map((tag: string) => tag.toLowerCase()) : [];
          const userTagsLower = userTags.map((tag: string) => tag.toLowerCase());
          const tagMatches = noteTagsLower.filter((tag: string) => 
            userTagsLower.some((userTag: string) => userTag.includes(tag) || tag.includes(userTag))
          ).length;
          score += tagMatches * 5;
          
          // Boost high-rated notes
          score += note.rating * 2;
          
          // Boost popular notes
          score += Math.log(note.downloads + 1) + Math.log(note.views + 1);
          
          return { ...note, recommendationScore: score };
        })
        .filter(note => note.recommendationScore > 0)
        .sort((a, b) => b.recommendationScore - a.recommendationScore)
        .slice(0, 15);
      
      res.json(recommendations);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      res.status(500).json({ message: "Failed to fetch recommendations" });
    }
  });

  // Get related notes for a specific note
  app.get("/api/notes/:id/related", async (req, res) => {
    try {
      const noteId = req.params.id;
      const currentNote = await storage.getNote(noteId);
      
      if (!currentNote) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      const allNotes = await storage.getAllNotes();
      
      // Find related notes based on subject, tags, course, professor
      const relatedNotes = allNotes
        .filter(note => note.id !== noteId)
        .map(note => {
          let similarity = 0;
          
          // Same subject
          if (note.subject === currentNote.subject) similarity += 5;
          
          // Same course
          if (note.course && currentNote.course && note.course === currentNote.course) similarity += 8;
          
          // Same professor
          if (note.professor && currentNote.professor && note.professor === currentNote.professor) similarity += 6;
          
          // Tag similarity
          if (note.tags && currentNote.tags) {
            const noteTagsLower = JSON.parse(note.tags).map((tag: string) => tag.toLowerCase());
            const currentTagsLower = JSON.parse(currentNote.tags).map((tag: string) => tag.toLowerCase());
            const commonTags = noteTagsLower.filter((tag: string) => currentTagsLower.includes(tag)).length;
            similarity += commonTags * 3;
          }
          
          // Title similarity (simple word matching)
          const noteTitleWords = note.title.toLowerCase().split(' ');
          const currentTitleWords = currentNote.title.toLowerCase().split(' ');
          const commonWords = noteTitleWords.filter((word: string) => 
            word.length > 3 && currentTitleWords.includes(word)
          ).length;
          similarity += commonWords * 2;
          
          return { ...note, similarity };
        })
        .filter(note => note.similarity > 0)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 6);
      
      res.json(relatedNotes);
    } catch (error) {
      console.error('Error fetching related notes:', error);
      res.status(500).json({ message: "Failed to fetch related notes" });
    }
  });

  // Get recent notes
  app.get("/api/notes/recent", async (req, res) => {
    try {
      const notes = await storage.getRecentNotes();
      res.json(notes);
    } catch (error) {
      console.error('Error fetching recent notes:', error);
      res.status(500).json({ message: "Failed to fetch recent notes" });
    }
  });

  // Get single note
  app.get("/api/notes/:id", async (req, res) => {
    try {
      const note = await storage.getNoteWithDetails(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      // Ensure Cloudinary URL is properly set
      if (!note.cloudinaryUrl && note.filePath) {
        return res.status(500).json({ message: "File URL not available" });
      }
      
      res.json(note);
    } catch (error) {
      console.error('Error fetching note:', error);
      res.status(500).json({ message: "Failed to fetch note" });
    }
  });

  // Delete a note (owner only)
  app.delete("/api/notes/:id", requireAuth, async (req, res) => {
    try {
      const noteId = req.params.id;
      const note = await storage.getNote(noteId);
      if (!note) return res.status(404).json({ message: "Note not found" });

      // Only owner can delete
      if (note.uploaderId !== req.session.userId) {
        return res.status(403).json({ message: "Forbidden: not the owner" });
      }

      await storage.deleteNote(noteId);
      res.json({ message: "Note deleted" });
    } catch (error) {
      console.error('Error deleting note:', error);
      res.status(500).json({ message: "Failed to delete note" });
    }
  });

  // Upload note
  app.post("/api/notes", requireAuth, async (req, res) => {
    console.log('File upload request received');
    // Handle file upload errors
    upload.single('file')(req, res, async (err: any) => {
      if (err) {
        return res.status(400).json({ 
          message: err.message || "File upload failed",
          error: err instanceof Error ? err.message : "Unknown error"
        });
      }
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      const file = req.file as Express.Multer.File;
      
      try {

      const { title, description, subject } = req.body;

      // Validate required fields
      if (!title || !subject) {
        return res.status(400).json({ message: "Title and subject are required" });
      }

      // Determine file type based on both MIME type and extension
      let fileType = 'text';
      const ext = ((file.originalname || '').toLowerCase().split('.').pop() || '');
      const mimeType = file.mimetype.toLowerCase();

      if (mimeType === 'application/pdf' || ext === 'pdf') {
        fileType = 'pdf';
      } else if (
        mimeType.startsWith('image/') || 
        ["jpg", "jpeg", "png", "gif", "webp"].includes(ext)
      ) {
        fileType = 'image';
      } else if (
        mimeType.startsWith('video/') || 
        ["mp4", "webm", "mov"].includes(ext)
      ) {
        fileType = 'video';
      } else if (
        mimeType.startsWith('text/') || 
        ["txt", "md", "json", "csv"].includes(ext) ||
        req.file.buffer.toString('utf8', 0, 100).match(/^[\x20-\x7F\n\r\t]*$/)
      ) {
        fileType = 'text';
      }

      // Upload to Cloudinary from buffer
      let cloudinaryUrl = null;
      try {
        const { uploadFileToCloudinary } = await import('./cloudinary.js');
        const path = await import('path');
        const os = await import('os');

        // Create uploads directory if it doesn't exist
        // Create uploads directory with proper permissions
        const uploadsDir = path.default.join(os.default.tmpdir(), 'notes-uploads');
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true, mode: 0o755 });
        }
        console.log('Using uploads directory:', uploadsDir);

        let tmpPath: string | undefined;
        try {
        // Log file details
        console.log('File upload received:', {
          filename: file.originalname,
          mimetype: file.mimetype,
          size: `${(file.size / 1024).toFixed(2)} KB`,
        });

        // Create uploads directory with proper permissions
        const uploadsDir = path.default.join(os.default.tmpdir(), 'notes-uploads');
        if (!fs.existsSync(uploadsDir)) {
          fs.mkdirSync(uploadsDir, { recursive: true, mode: 0o755 });
          console.log('Created uploads directory:', uploadsDir);
        }

        // Generate unique filename
        const ext = path.default.extname(file.originalname);
        const timestamp = Date.now();
        const uniqueId = randomBytes(8).toString('hex');
        const tmpFilename = `${timestamp}-${uniqueId}${ext}`;
        tmpPath = path.default.join(uploadsDir, tmpFilename);
        
        console.log('Temporary file path:', tmpPath);
        
        // Write the file with error handling
        await fs.promises.writeFile(tmpPath, file.buffer);
        console.log('File written successfully');

        // Verify file was written correctly
        const fileStats = await fs.promises.stat(tmpPath);
        if (fileStats.size !== file.size) {
          throw new Error(`File size mismatch: expected ${file.size}, got ${fileStats.size}`);
        }
        console.log('File size verified:', `${(fileStats.size / 1024).toFixed(2)} KB`);

        // Upload to Cloudinary
        console.log('Starting Cloudinary upload...');
        cloudinaryUrl = await uploadFileToCloudinary(tmpPath);
        
        if (!cloudinaryUrl) {
          throw new Error('Cloudinary upload failed: No URL returned');
        }

        // Cloudinary upload returned a URL (the upload helper already verifies via the
        // Cloudinary Admin API). Rely on that instead of attempting an unauthenticated
        // HTTP GET on the secure URL which can return 401 for some account settings.
        console.log('Cloudinary upload returned URL:', cloudinaryUrl);

        // Update file type based on extension and mimetype
        if (file.mimetype.startsWith('image/')) {
          fileType = 'image';
        } else if (file.mimetype === 'application/pdf') {
          fileType = 'pdf';
        } else if (file.mimetype.startsWith('text/') || file.mimetype === 'application/json') {
          fileType = 'text';
        } else if (file.mimetype.startsWith('video/')) {
          fileType = 'video';
        }

        console.log('File type determined:', fileType);

      } catch (error) {
        console.error('Upload process failed:', error);
        throw error;
      } finally {
        // Clean up temporary file
        try {
          if (fs.existsSync(tmpPath)) {
            await fs.promises.unlink(tmpPath);
            console.log('Temporary file cleaned up');
          }
        } catch (cleanupError) {
          console.error('Error cleaning up temporary file:', cleanupError);
          // Don't throw cleanup errors, but log them
        }
      }
      } catch (cloudErr) {
        console.error('Cloudinary upload failed:', cloudErr);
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
        fileName: file.originalname,
        fileSize: file.size,
        uploaderId: req.session.userId!, // Use authenticated user
        cloudinaryUrl,
      };

      // filePath is only used for schema validation, but always set to cloudinaryUrl
      const validatedData = insertNoteSchema.parse({ ...noteData, filePath: cloudinaryUrl });
      const note = await storage.createNote(validatedData);

      res.status(201).json(note);
    } catch (error) {
      console.error('Error uploading note:', error);
      res.status(500).json({ message: "Failed to upload note", error: error instanceof Error ? error.message : error });
    }
  });
});

  // Setup file routes
  // Attach storage to the express app instance so file routes can access it via app.storage
  // (setupFileRoutes expects app.storage to exist at runtime)
  (app as any).storage = storage;
  setupFileRoutes(app as any);

  // Get note with details (includes user context like bookmarks, ratings)
  app.get("/api/notes/:id/details", async (req, res) => {
    try {
      const userId = req.session.userId;
      const noteWithDetails = await storage.getNoteWithDetails(req.params.id, userId);
      if (!noteWithDetails) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      // Increment view count
      await storage.incrementViews(req.params.id);
      
      res.json(noteWithDetails);
    } catch (error) {
      console.error('Error fetching note details:', error);
      res.status(500).json({ message: "Failed to fetch note details" });
    }
  });

  // Get note comments
  app.get("/api/notes/:id/comments", async (req, res) => {
    try {
      const comments = await storage.getNoteComments(req.params.id);
      res.json(comments);
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  // Create comment
  app.post("/api/comments", requireAuth, async (req, res) => {
    try {
      const { noteId, content, parentId } = req.body;
      
      if (!noteId || !content) {
        return res.status(400).json({ message: "Note ID and content are required" });
      }
      
      const comment = await storage.createComment({
        noteId,
        userId: req.session.userId!,
        content,
        parentId: parentId || undefined,
      });
      
      res.status(201).json(comment);
    } catch (error) {
      console.error('Error creating comment:', error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  // Get user profile
  app.get("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const profile = await storage.getUserProfile(req.session.userId!);
      if (!profile) {
        return res.status(404).json({ message: "User profile not found" });
      }
      res.json(profile);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Get user's notes
  app.get("/api/user/notes", requireAuth, async (req, res) => {
    try {
      const notes = await storage.getNotesByUser(req.session.userId!);
      res.json(notes);
    } catch (error) {
      console.error('Error fetching user notes:', error);
      res.status(500).json({ message: "Failed to fetch user notes" });
    }
  });

  // Get user's bookmarks
  app.get("/api/user/bookmarks", requireAuth, async (req, res) => {
    try {
      const bookmarks = await storage.getUserBookmarks(req.session.userId!);
      res.json(bookmarks);
    } catch (error) {
      console.error('Error fetching bookmarks:', error);
      res.status(500).json({ message: "Failed to fetch bookmarks" });
    }
  });

  // Get user stats
  app.get("/api/user/stats", requireAuth, async (req, res) => {
    try {
      const userId = req.session.userId!;
      const userNotes = await storage.getNotesByUser(userId);
      
      // Calculate stats from user's notes
      const totalViews = userNotes.reduce((sum: number, note: NoteWithUploader) => sum + note.views, 0);
      const ratingsSum = userNotes.reduce((sum: number, note: NoteWithUploader) => sum + note.rating, 0);
      const avgRating = userNotes.length > 0 ? (ratingsSum / userNotes.length) : 0;
      
      // For monthly stats, we'll just use simplified calculations for now
      const thisMonthUploads = userNotes.filter((note: NoteWithUploader) => {
        const noteDate = new Date(note.createdAt);
        const now = new Date();
        return noteDate.getMonth() === now.getMonth() && 
               noteDate.getFullYear() === now.getFullYear();
      }).length;
      
      const thisMonthDownloads = Math.floor(userNotes.reduce((sum: number, note: NoteWithUploader) => sum + note.downloads, 0) * 0.1); // Estimate

      const stats = {
        totalViews,
        avgRating: Number(avgRating.toFixed(1)),
        thisMonthUploads,
        thisMonthDownloads,
      };
      
      res.json(stats);
    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  // Create bookmark
  app.post("/api/bookmarks", requireAuth, async (req, res) => {
    try {
      const { noteId } = req.body;
      
      if (!noteId) {
        return res.status(400).json({ message: "Note ID is required" });
      }

      // Check if note exists
      const note = await storage.getNote(noteId);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }
      
      // Check if already bookmarked
      const isBookmarked = await storage.isBookmarked(noteId, req.session.userId!);
      if (isBookmarked) {
        return res.status(400).json({ message: "Note already bookmarked" });
      }
      
      const bookmark = await storage.createBookmark({
        noteId,
        userId: req.session.userId!,
      });
      
      res.status(201).json(bookmark);
    } catch (error) {
      console.error('Error creating bookmark:', error);
      res.status(500).json({ message: "Failed to create bookmark" });
    }
  });

  // Remove bookmark
  app.delete("/api/bookmarks/:noteId", requireAuth, async (req, res) => {
    try {
      // Check if note exists
      const note = await storage.getNote(req.params.noteId);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }

      const isBookmarked = await storage.isBookmarked(req.params.noteId, req.session.userId!);
      if (!isBookmarked) {
        return res.status(404).json({ message: "Bookmark not found" });
      }

      await storage.removeBookmark(req.params.noteId, req.session.userId!);
      res.json({ message: "Bookmark removed" });
    } catch (error) {
      console.error('Error removing bookmark:', error);
      res.status(500).json({ message: "Failed to remove bookmark" });
    }
  });

  // Create like
  app.post("/api/likes", requireAuth, async (req, res) => {
    try {
      const { noteId } = req.body;
      if (!noteId) return res.status(400).json({ message: "Note ID is required" });

      const note = await storage.getNote(noteId);
      if (!note) return res.status(404).json({ message: "Note not found" });

      const alreadyLiked = await storage.isLiked(noteId, req.session.userId!);
      if (alreadyLiked) return res.status(400).json({ message: "Note already liked" });

      const like = await storage.createLike({ noteId, userId: req.session.userId! });
      res.status(201).json(like);
    } catch (error) {
      console.error('Error creating like:', error);
      res.status(500).json({ message: "Failed to create like" });
    }
  });

  // Remove like
  app.delete("/api/likes/:noteId", requireAuth, async (req, res) => {
    try {
      const note = await storage.getNote(req.params.noteId);
      if (!note) return res.status(404).json({ message: "Note not found" });

      const liked = await storage.isLiked(req.params.noteId, req.session.userId!);
      if (!liked) return res.status(404).json({ message: "Like not found" });

      await storage.removeLike(req.params.noteId, req.session.userId!);
      res.json({ message: "Like removed" });
    } catch (error) {
      console.error('Error removing like:', error);
      res.status(500).json({ message: "Failed to remove like" });
    }
  });

  return httpServer;
}
