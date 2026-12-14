import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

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
  const ext = path.extname(file.originalname || '') || '.jpg';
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

  const uploads = files.map((file) =>
    isCloudinaryConfigured
      ? uploadBufferToCloudinary(file.buffer, folder)
      : saveBufferLocally(file)
  );

  return Promise.all(uploads);
}
