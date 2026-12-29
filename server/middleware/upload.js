const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, unique);
  },
});

const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_DOC_MIMES = [...ALLOWED_IMAGE_MIMES, 'application/pdf'];

function createUploader(allowedMimes = ALLOWED_IMAGE_MIMES, maxSizeMb = 5) {
  return multer({
    storage,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!allowedMimes.includes(file.mimetype)) {
        return cb(
          new Error(`Unsupported file type (${file.mimetype}). Allowed: ${allowedMimes.join(', ')}`)
        );
      }
      cb(null, true);
    },
  });
}

const uploadImage = createUploader(ALLOWED_IMAGE_MIMES, 5);
const uploadDocument = createUploader(ALLOWED_DOC_MIMES, 8);

module.exports = { uploadImage, uploadDocument, uploadDir };
