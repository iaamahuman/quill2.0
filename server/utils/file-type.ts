import { fileTypeFromBuffer } from 'file-type';

export async function determineFileType(buffer: Buffer, originalFilename: string): Promise<string> {
  // First try to detect file type from buffer
  const fileType = await fileTypeFromBuffer(buffer);
  
  if (fileType) {
    if (fileType.mime.startsWith('image/')) return 'image';
    if (fileType.mime === 'application/pdf') return 'pdf';
    if (fileType.mime.startsWith('video/')) return 'video';
    if (fileType.mime.startsWith('text/')) return 'text';
  }
  
  // Fallback to extension checking
  const ext = originalFilename.toLowerCase().split('.').pop();
  switch (ext) {
    case 'pdf': return 'pdf';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
    case 'webp': return 'image';
    case 'txt':
    case 'md':
    case 'json': return 'text';
    case 'mp4':
    case 'webm':
    case 'mov': return 'video';
    default: return 'unknown';
  }
}