import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from .env file
dotenv.config({ path: resolve(__dirname, '../.env') });

// Validate required environment variables
const requiredEnvVars = {
  // Cloudinary
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  
  // Session
  SESSION_SECRET: process.env.SESSION_SECRET,
} as const;

// Check for missing environment variables
const missingVars = Object.entries(requiredEnvVars)
  .filter(([_, value]) => !value)
  .map(([key]) => key);

if (missingVars.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
}

// Export typed config
export const config = {
  cloudinary: {
    cloudName: requiredEnvVars.CLOUDINARY_CLOUD_NAME,
    apiKey: requiredEnvVars.CLOUDINARY_API_KEY,
    apiSecret: requiredEnvVars.CLOUDINARY_API_SECRET,
  },
  session: {
    secret: requiredEnvVars.SESSION_SECRET,
  },
  server: {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 5001,
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  upload: {
    maxFileSize: process.env.MAX_FILE_SIZE || '25MB',
    allowedFileTypes: process.env.ALLOWED_FILE_TYPES?.split(',') || [
      'jpeg', 'jpg', 'png', 'gif', 'webp', 
      'pdf', 'txt', 'md', 
      'doc', 'docx', 
      'ppt', 'pptx',
      'mp4', 'webm', 'mov'
    ],
  },
} as const;