import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET || (nodeEnv === 'test' ? 'test-jwt-secret-key' : '');
const insecureJwtSecrets = new Set([
  'dev-only-insecure-secret-change-me',
  'replace-with-a-strong-random-secret',
]);

if (nodeEnv !== 'test' && (jwtSecret.length < 32 || insecureJwtSecrets.has(jwtSecret))) {
  throw new Error('JWT_SECRET must be set to a unique secret of at least 32 characters outside test mode.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fixit',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  duplicateRadiusMeters: Number(process.env.DUPLICATE_RADIUS_METERS) || 250,
  overdueDays: {
    low: Number(process.env.OVERDUE_DAYS_LOW) || 14,
    medium: Number(process.env.OVERDUE_DAYS_MEDIUM) || 7,
    high: Number(process.env.OVERDUE_DAYS_HIGH) || 3,
    critical: Number(process.env.OVERDUE_DAYS_CRITICAL) || 1,
  },
};
