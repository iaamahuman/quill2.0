import { Request } from 'express';
import { Note } from '@shared/schema';

/**
 * Simple viewer that defaults to Google Docs Viewer for embedded previews.
 * Native viewers (tabs, embedded video/image players, prism highlighting, etc.)
 * have been removed in favor of a lean, single-purpose page which embeds
 * Google Docs Viewer and provides Download / Open External controls.
 */

export function renderViewer(note: Note, req: Request): string {
  const downloadUrl = `/api/notes/${note.id}/download`;
  const encoded = encodeURIComponent(note.cloudinaryUrl);
  const googleViewerUrl = `https://docs.google.com/gview?embedded=true&url=${encoded}`;

  let embedHtml = '';
  const proxyUrl = `/api/notes/${note.id}/proxy`;

  if (note.fileType === 'image') {
    embedHtml = `<img src="${proxyUrl}" alt="${note.title}" style="width:100%;height:100vh;object-fit:contain;background:#111"/>`;
  } else if (note.fileType === 'pdf') {
    // For PDFs, show download and external open options prominently
    // PDF embedding/viewing is unreliable, so guide users to download or open externally
    embedHtml = `
      <div style="width:100%;height:100vh;background:#111;display:flex;align-items:center;justify-content:center;">
        <div style="text-align:center;color:#fff;padding:40px;">
          <div style="font-size:48px;margin-bottom:20px;">📄</div>
          <h2 style="margin:0 0 20px 0;font-size:24px;">PDF File</h2>
          <p style="margin:0 0 30px 0;color:#aaa;font-size:14px;">${note.fileName}</p>
          <div style="display:flex;gap:16px;justify-content:center;flex-wrap:wrap;">
            <a href="${downloadUrl}" style="background:#4f46e5;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;">⬇️ Download PDF</a>
            <a href="${note.cloudinaryUrl}" target="_blank" rel="noreferrer" style="background:#666;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:bold;">🔗 Open External</a>
          </div>
        </div>
      </div>
    `;
  } else if (note.fileType === 'video') {
    embedHtml = `
      <video controls playsinline style="width:100%;height:100vh;background:#000;object-fit:contain">
        <source src="${proxyUrl}" />
        Your browser does not support the video tag. <a href="${proxyUrl}">Open</a>
      </video>
    `;
  } else {
    embedHtml = `<iframe class="viewer" src="${googleViewerUrl}" frameborder="0" allowfullscreen style="width:100%;height:100vh;border:0;margin:0;padding:0"></iframe>`;
  }

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${note.title}</title>
    <style>
      body,html{margin:0;padding:0;height:100vh;background:#111;color:#fff;font-family:system-ui;overflow:hidden}
      body{display:flex;flex-direction:column}
      .content{flex:1;overflow:auto;padding:20px}
      .toolbar{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:999;background:rgba(0,0,0,0.8);padding:12px 16px;border-radius:8px}
      .btn{background:rgba(100,150,255,0.2);border:1px solid rgba(100,150,255,0.5);color:#fff;padding:8px 12px;border-radius:4px;text-decoration:none;font-size:12px;cursor:pointer;transition:all 0.2s}
      .btn:hover{background:rgba(100,150,255,0.4)}
    </style>
  </head>
  <body>
    <div class="content">
      ${embedHtml}
    </div>
    <div class="toolbar">
      <a class="btn" href="${downloadUrl}">📥 Download</a>
      <a class="btn" href="${note.cloudinaryUrl}" target="_blank">🔗 External</a>
    </div>
  </body>
</html>`;
}