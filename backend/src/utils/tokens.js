import crypto from 'crypto';

/**
 * Generates a human-friendly unique reference ID like FIX-2026-A8K3P9
 */
export function generateReferenceId() {
  const year = new Date().getFullYear();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `FIX-${year}-${randomPart}`;
}

/**
 * Generates a secure random tracking token for anonymous / registration-free tracking
 */
export function generateTrackingToken() {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Hashes a tracking token or voter fingerprint using SHA-256
 */
export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}
