import { v2 as cloudinary } from 'cloudinary';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env vars
dotenv.config();

cloudinary.config({
  cloud_name: 'dues41qg7',
  api_key: '714564887579849',
  api_secret: 'oN5UGiksa-t0lE1GwdvnFx03RkY'
});

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

// Test upload using our credentials
async function testCloudinaryUpload() {
  try {
    const result = await cloudinary.uploader.upload('./uploads/biology-cell-structure.txt', {
      resource_type: 'raw',
      folder: 'test-uploads',
    });
    console.log('Upload successful:', result);
  } catch (error) {
    console.error('Upload failed:', error);
  }
}

testCloudinaryUpload();