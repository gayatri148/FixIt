import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fixit',
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret-key' : 'dev-only-insecure-secret-change-me'),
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
