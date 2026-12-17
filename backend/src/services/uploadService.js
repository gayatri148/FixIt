import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';
import { detectImageType } from '../utils/imageType.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(buffer);
  });
}

async function saveBufferLocally(file) {
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const imageType = detectImageType(file.buffer);
  if (!imageType) {
    throw new AppError('Uploaded file content is not a supported image format.', 400);
  }
  const ext = imageType.extension;
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(LOCAL_UPLOAD_DIR, filename);
  await fs.writeFile(fullPath, file.buffer);
  return {
    url: `/uploads/${filename}`,
    publicId: filename,
  };
}

export async function uploadIssueImages(files = [], folder = 'fixit/issues') {
  if (!files || files.length === 0) return [];

  const uploads = files.map(async (file) => {
    if (!detectImageType(file.buffer)) {
      throw new AppError('Uploaded file content is not a supported image format.', 400);
    }
    if (isCloudinaryConfigured) {
      try {
        return await uploadBufferToCloudinary(file.buffer, folder);
      } catch (err) {
        console.warn('Cloudinary upload failed, falling back to local storage:', err.message);
      }
    }
    return saveBufferLocally(file);
  });

  return Promise.all(uploads);
}
