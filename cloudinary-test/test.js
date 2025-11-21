import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env vars
dotenv.config({ path: join(dirname(__dirname), '.env') });

// Configure Cloudinary with your credentials
cloudinary.config({
  cloud_name: 'dues41qg7',
  api_key: '714564887579849',
  api_secret: 'oN5UGiksa-t0lE1GwdvnFx03RkY'
});

// Test upload using our credentials
async function testCloudinaryUpload() {
  try {
    const result = await cloudinary.uploader.upload(join(dirname(__dirname), 'uploads', 'test.txt'), {
      resource_type: 'raw',
      folder: 'test-uploads',
    });
    console.log('Upload successful:', result);
  } catch (error) {
    console.error('Upload failed:', error);
  }
}

testCloudinaryUpload();