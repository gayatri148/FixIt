import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('dotenv', () => ({
  default: { config: vi.fn() },
}));

const originalNodeEnv = process.env.NODE_ENV;
const originalJwtSecret = process.env.JWT_SECRET;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
  vi.resetModules();
});

describe('JWT secret configuration', () => {
  it('uses the test-only secret in test mode', async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.JWT_SECRET;

    const { env } = await import('../src/config/env.js');

    expect(env.jwtSecret).toBe('test-jwt-secret-key');
  });

  it.each([
    ['is missing', undefined],
    ['is too short', 'short-secret'],
    ['uses the insecure development default', 'dev-only-insecure-secret-change-me'],
    ['uses the documented placeholder', 'replace-with-a-strong-random-secret'],
  ])('rejects a JWT secret that %s outside test mode', async (_reason, secret) => {
    process.env.NODE_ENV = 'production';
    if (secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = secret;

    await expect(import('../src/config/env.js')).rejects.toThrow(
      'JWT_SECRET must be set to a unique secret of at least 32 characters outside test mode.'
    );
  });

  it('accepts a configured secret of at least 32 characters outside test mode', async () => {
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = 'a-unique-configured-secret-with-32-characters';

    const { env } = await import('../src/config/env.js');

    expect(env.jwtSecret).toBe(process.env.JWT_SECRET);
  });
});
