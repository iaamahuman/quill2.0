// Google Cloud Storage integration for file uploads
import { Storage } from '@google-cloud/storage';
import path from 'path';
import fs from 'fs';

// Load credentials from environment or JSON file
const GOOGLE_CLOUD_PROJECT = process.env.GOOGLE_CLOUD_PROJECT;
const GOOGLE_CLOUD_BUCKET = process.env.GOOGLE_CLOUD_BUCKET;
const GOOGLE_APPLICATION_CREDENTIALS = process.env.GOOGLE_APPLICATION_CREDENTIALS;

if (!GOOGLE_CLOUD_PROJECT || !GOOGLE_CLOUD_BUCKET || !GOOGLE_APPLICATION_CREDENTIALS) {
  throw new Error('Missing Google Cloud Storage configuration. Set GOOGLE_CLOUD_PROJECT, GOOGLE_CLOUD_BUCKET, and GOOGLE_APPLICATION_CREDENTIALS in your environment.');
}

const storage = new Storage({
  projectId: GOOGLE_CLOUD_PROJECT,
  keyFilename: GOOGLE_APPLICATION_CREDENTIALS,
});

const bucket = storage.bucket(GOOGLE_CLOUD_BUCKET);

export async function uploadFileToGCS(localFilePath: string, destFileName: string): Promise<string> {
  await bucket.upload(localFilePath, {
    destination: destFileName,
    public: true,
    metadata: {
      cacheControl: 'public, max-age=31536000',
    },
  });
  // Return public URL
  return `https://storage.googleapis.com/${GOOGLE_CLOUD_BUCKET}/${destFileName}`;
}

// Example usage:
// const url = await uploadFileToGCS('/path/to/file.txt', 'uploads/file.txt');
