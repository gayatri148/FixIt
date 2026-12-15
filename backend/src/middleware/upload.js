import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { detectImageType } from '../utils/imageType.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new AppError('Only JPEG, PNG, and WEBP image files are allowed.', 400));
  }
  return cb(null, true);
}

export function validateUploadedImages(req, _res, next) {
  for (const file of req.files || []) {
    const detectedType = detectImageType(file.buffer);
    if (!detectedType || (file.mimetype !== detectedType.mimeType && file.mimetype !== 'image/jpg')) {
      return next(new AppError('Uploaded file content does not match a supported image format.', 400));
    }
    file.detectedImageType = detectedType;
  }
  return next();
}

export const uploadImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per file
    files: 5,
  },
});
