// One-time script to delete all files from Cloudinary 'uploads' folder
const { v2: cloudinary } = require('cloudinary');
require('dotenv').config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function deleteAllUploads() {
  let nextCursor = undefined;
  let totalDeleted = 0;
  do {
    const result = await cloudinary.api.resources({
      type: 'upload',
      prefix: 'uploads/',
      max_results: 100,
      next_cursor: nextCursor,
    });
    for (const resource of result.resources) {
      const publicId = resource.public_id;
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: resource.resource_type });
        console.log('Deleted:', publicId);
        totalDeleted++;
      } catch (err) {
        console.error('Failed to delete:', publicId, err.message);
      }
    }
    nextCursor = result.next_cursor;
  } while (nextCursor);
  console.log('Total deleted:', totalDeleted);
}

deleteAllUploads().catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});
