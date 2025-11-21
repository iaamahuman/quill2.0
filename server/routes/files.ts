import { Request, Response, Express, Application } from 'express';
import { pipeline } from 'stream';
import { Readable } from 'stream';
import { promisify } from 'util';
const pipelineAsync = promisify(pipeline);
import { Note, NoteWithDetails } from '@shared/schema';
import { renderViewer } from '../utils/file-viewer';
import { SQLiteStorage } from '../db';

interface AppWithStorage extends Application {
  storage: SQLiteStorage;
}

export function setupRoutes(app: AppWithStorage) {
  app.get("/api/notes/:id/view", async (req: Request, res: Response) => {
    try {
      const note = await app.storage.getNote(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }

      // Increment view count
      await app.storage.incrementViews(req.params.id);

      if (!note.cloudinaryUrl) {
        console.error('Note found but has no Cloudinary URL:', { noteId: req.params.id, note });
        return res.status(404).json({ message: "File URL not available" });
      }

      // Do not attempt an unauthenticated server-side fetch of the Cloudinary URL.
      // Some Cloudinary account settings / access modes can cause server-side
      // GETs to return 401/403 even when the file is embeddable in the browser.
      // Rely on the presence of `note.cloudinaryUrl` and let the client/browser
      // request the resource (Google Viewer or direct link) instead.

      // Set security headers
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'public, max-age=300'); // Cache for 5 minutes
      res.setHeader('X-Content-Type-Options', 'nosniff');
      // Do not set X-Frame-Options here; it prevents embedding external
      // viewers like Google Docs. Rely on a restrictive Content-Security-Policy
      // instead to allow specific frame sources.
      res.setHeader('Content-Security-Policy', 
        "default-src 'self' data: blob:; " +
        "style-src 'self' 'unsafe-inline'; " +
        "script-src 'self' 'unsafe-inline';"
      );

      // Only call res.send once, after headers
      return res.send(renderViewer(note, req));
    } catch (error) {
      console.error('Error viewing note:', error);
      res.status(500).json({ message: "Failed to view note" });
    }
  });

  app.get("/api/notes/:id/download", async (req: Request, res: Response) => {
    try {
      const note = await app.storage.getNote(req.params.id);
      if (!note) {
        return res.status(404).json({ message: "Note not found" });
      }

      // Increment download count
      await app.storage.incrementDownloads(req.params.id);

      // Fetch and stream the file
      if (!note.cloudinaryUrl) {
        return res.status(404).json({ message: "File not found or not stored in the cloud." });
      }

      try {
        const response = await fetch(note.cloudinaryUrl);
        if (!response.ok) {
          console.error('Cloudinary URL not accessible:', { 
            url: note.cloudinaryUrl,
            status: response.status,
            statusText: response.statusText
          });
          return res.status(404).json({ message: "File not accessible" });
        }

        // Set download headers
        res.setHeader('Content-Type', response.headers.get('content-type') || 'application/octet-stream');
        res.setHeader('Content-Disposition', `attachment; filename="${note.fileName}"`);
        res.setHeader('Cache-Control', 'no-cache');

        // Stream the response to the client using Node.js pipeline
        if (response.body) {
          const nodeStream = Readable.fromWeb(response.body);
          try {
            await pipelineAsync(nodeStream, res);
          } catch (err) {
            console.error('Error streaming file:', err);
            if (!res.headersSent) res.status(500).json({ message: 'Error streaming file' });
          }
        } else {
          res.status(204).end();
        }
      } catch (downloadError) {
        console.error('Error downloading file from Cloudinary:', downloadError);
        return res.status(503).json({ message: "Unable to access file storage" });
      }
    } catch (error) {
      console.error('Error downloading note:', error);
      res.status(500).json({ message: "Failed to download note" });
    }
    });

    // Proxy endpoint to stream a note's file through the server. This helps
    // avoid client-side CORS/redirect issues when embedding Cloudinary files.
    app.get("/api/notes/:id/proxy", async (req: Request, res: Response) => {
      try {
        const note = await app.storage.getNote(req.params.id);
        if (!note || !note.cloudinaryUrl) return res.status(404).json({ message: 'File not found' });

        const response = await fetch(note.cloudinaryUrl);
        if (!response.ok) {
          console.error('Proxy fetch failed:', response.status, response.statusText);
          return res.status(502).json({ message: 'Failed to fetch remote file' });
        }

        // Prefer a content-type inferred from our stored `fileType` when possible
        const fileType = (note.fileType || '').toString().toLowerCase();
        let contentType = response.headers.get('content-type') || 'application/octet-stream';

        if (fileType.includes('pdf')) {
          contentType = 'application/pdf';
        } else if (fileType.includes('png')) contentType = 'image/png';
        else if (fileType.includes('jpg') || fileType.includes('jpeg')) contentType = 'image/jpeg';
        else if (fileType.includes('gif')) contentType = 'image/gif';
        else if (fileType.includes('mp4') || fileType.includes('mov') || fileType.includes('webm') || fileType.startsWith('video')) contentType = 'video/mp4';

        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=300');

        // Stream the response to the client using Node.js pipeline
        if (response.body) {
          const nodeStream = Readable.fromWeb(response.body);
          // If Cloudinary provided content-length, forward it
          const contentLength = response.headers.get('content-length');
          if (contentLength) res.setHeader('Content-Length', contentLength);
          try {
            await pipelineAsync(nodeStream, res);
          } catch (err) {
            console.error('Error streaming proxy response:', err);
            if (!res.headersSent) res.status(500).json({ message: 'Error streaming file' });
          }
        } else {
          res.status(204).end();
        }
      } catch (err) {
        console.error('Proxy endpoint error:', err);
        res.status(500).json({ message: 'Proxy failed' });
      }
    });
  }