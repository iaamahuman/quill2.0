// Script to set all Cloudinary 'uploads' files to public access_mode
const { v2: cloudinary } = require('cloudinary');
require('dotenv').config({ path: '../.env' });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function makeAllPublic() {
  let nextCursor = undefined;
  let totalUpdated = 0;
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
        await cloudinary.api.update(publicId, { access_mode: 'public', resource_type: resource.resource_type });
        console.log('Set public:', publicId);
        totalUpdated++;
      } catch (err) {
        console.error('Failed to update:', publicId, err.message);
      }
    }
    nextCursor = result.next_cursor;
  } while (nextCursor);
  console.log('Total updated to public:', totalUpdated);
}

makeAllPublic().catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});
