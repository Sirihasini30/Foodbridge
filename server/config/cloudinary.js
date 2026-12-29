const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

/**
 * Uploads a multer file either to Cloudinary (if configured) or preserves it in local server/uploads.
 * Returns { url, storageProvider }.
 */
async function storeUploadedFile(file, folder = 'foodbridge') {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder,
        resource_type: 'auto',
      });
      // Remove temporary local file after successful cloud upload
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return { url: result.secure_url, storageProvider: 'cloudinary' };
    } catch (err) {
      console.error('Cloudinary upload failed, falling back to local storage:', err.message);
    }
  }

  const filename = path.basename(file.path);
  return {
    url: `/uploads/${filename}`,
    storageProvider: 'local',
  };
}

module.exports = { isCloudinaryConfigured, storeUploadedFile };
