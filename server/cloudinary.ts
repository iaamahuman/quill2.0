// Cloudinary integration for file uploads
import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import { config } from './config';

// Configure Cloudinary with credentials
const cloudinaryConfig = {
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
};

console.log('Initializing Cloudinary with config:', {
  cloud_name: cloudinaryConfig.cloud_name,
  api_key: cloudinaryConfig.api_key?.substring(0, 4) + '...',
  configured: !!cloudinaryConfig.cloud_name && !!cloudinaryConfig.api_key && !!cloudinaryConfig.api_secret
});

cloudinary.config(cloudinaryConfig);

export async function uploadFileToCloudinary(localFilePath: string, folder = 'uploads'): Promise<string> {
  const maxRetries = 3;
  const backoffDelay = 1000; // Start with 1 second delay

  async function verifyFile() {
    console.log('Verifying file:', localFilePath);
    
    if (!fs.existsSync(localFilePath)) {
      throw new Error(`File not found: ${localFilePath}`);
    }

    const fileStats = await fs.promises.stat(localFilePath);
    console.log('File stats:', {
      size: `${(fileStats.size / 1024).toFixed(2)} KB`,
      created: fileStats.birthtime,
      modified: fileStats.mtime
    });

    if (fileStats.size === 0) {
      throw new Error('File is empty');
    }
    
    // Read first few bytes to verify file is readable
    const fd = await fs.promises.open(localFilePath, 'r');
    const buffer = Buffer.alloc(64);
    await fd.read(buffer, 0, 64, 0);
    await fd.close();
    
    return fileStats;
  }

  async function attemptUpload(attempt: number): Promise<string> {
    console.log(`Upload attempt ${attempt + 1}/${maxRetries} for: ${localFilePath}`);
    
    await verifyFile();

    return new Promise((resolve, reject) => {
      // Use 'raw' resource type for PDFs and other non-image files
      const ext = localFilePath.split('.').pop()?.toLowerCase();
      const isPdf = ext === 'pdf';
      let uploadOptions: {
        folder: string;
        resource_type: 'raw' | 'auto';
        type: string;
        use_filename: boolean;
        unique_filename: boolean;
        overwrite: boolean;
        access_mode: string;
        timeout: number;
        tags: string[];
        filename_override?: string;
      } = {
        folder,
        resource_type: isPdf ? 'raw' : 'auto',
        type: 'upload',
        use_filename: true,
        unique_filename: true,
        overwrite: false,
        access_mode: 'public',
        timeout: 120000,
        tags: ['notes-app'],
      };
      if (isPdf) {
        // Ensure filename ends with .pdf
        const fileName = localFilePath.split(/[\\/]/).pop() || 'file.pdf';
        uploadOptions.filename_override = fileName.endsWith('.pdf') ? fileName : fileName + '.pdf';
      }

      console.log('Upload options:', uploadOptions);

      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, result) => {
          if (error) {
            console.error(`Cloudinary upload error (attempt ${attempt + 1}):`, {
              message: error.message,
              http_code: error.http_code,
              error_info: error.error?.message
            });
            reject(new Error(`Cloudinary upload failed: ${error.message}`));
            return;
          }
          
          if (!result?.secure_url) {
            console.error(`No secure_url in result (attempt ${attempt + 1}):`, result);
            reject(new Error('Upload failed: No secure_url returned'));
            return;
          }

          console.log('Upload successful:', {
            url: result.secure_url,
            public_id: result.public_id,
            format: result.format,
            resource_type: result.resource_type,
            bytes: result.bytes,
            created_at: result.created_at
          });

          // Verify the uploaded resource via the Cloudinary Admin API using the returned public_id.
          // This uses our configured API key/secret and is more reliable than attempting an unauthenticated
          // HTTP GET on the secure_url (which can return 401 for some account/settings).
          cloudinary.api.resource(result.public_id, { resource_type: result.resource_type })
            .then(async resource => {
              console.log('Cloudinary resource verified:', {
                public_id: result.public_id,
                bytes: resource.bytes,
                format: resource.format,
                access_mode: resource.access_mode,
                type: resource.type,
                url: result.secure_url
              });
              if (resource.access_mode !== 'public') {
                console.warn('WARNING: Uploaded file is not public! Attempting to update access_mode...', { public_id: result.public_id });
                try {
                  await cloudinary.api.update(result.public_id, { access_mode: 'public', resource_type: isPdf ? 'raw' : result.resource_type });
                  console.log('Access mode updated to public for:', result.public_id);
                } catch (updateErr) {
                  console.error('Failed to update access_mode to public:', updateErr);
                }
              }
              resolve(result.secure_url);
            })
            .catch(err => {
              console.error('Cloudinary API verification failed:', err);
              reject(new Error(`Upload verification failed: ${err.message}`));
            });
        }
      );

      uploadStream.on('error', (err) => {
        console.error(`Upload stream error (attempt ${attempt + 1}):`, err);
        reject(new Error(`Upload stream error: ${err.message}`));
      });

      const fileStream = fs.createReadStream(localFilePath);
      let bytesRead = 0;
      
      fileStream.on('data', (chunk) => {
        bytesRead += chunk.length;
        console.log(`Upload progress: ${(bytesRead / 1024).toFixed(2)} KB`);
      });
      
      fileStream.on('error', (err) => {
        console.error(`File read error (attempt ${attempt + 1}):`, err);
        reject(new Error(`File read error: ${err.message}`));
      });

      fileStream.on('end', () => {
        console.log(`File read completed. Total size: ${(bytesRead / 1024).toFixed(2)} KB`);
      });

      fileStream.pipe(uploadStream);
    });
  }

  let lastError: Error | undefined;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await attemptUpload(attempt);
    } catch (error) {
      lastError = error as Error;
      console.error(`Upload attempt ${attempt + 1} failed:`, error);
      
      if (attempt < maxRetries - 1) {
        const delay = backoffDelay * Math.pow(2, attempt); // Exponential backoff
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(`Upload failed after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`);
}

// Example usage:
// const url = await uploadFileToCloudinary('/path/to/file.txt');

export async function deleteFileFromCloudinary(fileUrl: string): Promise<boolean> {
  try {
    if (!fileUrl) return false;

    // Try to extract public_id from the Cloudinary URL. Typical URL form:
    // https://res.cloudinary.com/<cloud_name>/<resource_type>/upload/v<version>/<folder>/<public_id>.<ext>
    const m = fileUrl.match(/\/upload\/(?:v\d+\/)?(.+)$/);
    if (!m || !m[1]) {
      console.warn('Could not extract public_id from Cloudinary URL:', fileUrl);
      return false;
    }

    // Remove file extension from the tail to get the public_id
    let publicId = m[1];
    // Strip querystring if present
    publicId = publicId.split('?')[0];
    // Remove extension
    publicId = publicId.replace(/\.[a-zA-Z0-9]+$/, '');

    console.log('Attempting Cloudinary destroy for public_id:', publicId);

    const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'auto' });
    console.log('Cloudinary destroy result:', result);
    // result.result === 'ok' for success, or 'not_found'
    return result.result === 'ok' || result.result === 'not_found';
  } catch (err) {
    console.error('Error deleting file from Cloudinary:', err);
    return false;
  }
}
