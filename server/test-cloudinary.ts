import { uploadFileToCloudinary } from './cloudinary.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testCloudinaryUpload() {
  try {
    // Create a small test file
    const testFilePath = path.join(__dirname, 'test-upload.txt');
    await fs.writeFile(testFilePath, 'Test content for Cloudinary upload');
    
    console.log('Created test file:', testFilePath);
    
    // Try to upload it
    console.log('Attempting to upload to Cloudinary...');
    const uploadedUrl = await uploadFileToCloudinary(testFilePath);
    console.log('Upload successful! URL:', uploadedUrl);
    
    // Clean up test file
    await fs.unlink(testFilePath);
    console.log('Test file cleaned up');
    
    return true;
  } catch (error) {
    console.error('Cloudinary test failed:', error);
    return false;
  }
}

// Run the test
testCloudinaryUpload()
  .then(success => {
    console.log('Test completed:', success ? 'PASSED' : 'FAILED');
    process.exit(success ? 0 : 1);
  });