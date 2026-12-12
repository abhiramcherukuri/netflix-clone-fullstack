import { describe, it, expect, beforeEach, vi } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  verifyAccessToken: vi.fn(),
  exists: vi.fn(),
  get: vi.fn(),
}));

vi.mock('../config/index.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../config/index.ts')>()),
  verifyAccessToken: mocks.verifyAccessToken,
  getRedisClient: () => ({ exists: mocks.exists, get: mocks.get }),
}));

import { authenticate } from './auth.middleware.ts';
import { errorHandler } from './error.middleware.ts';
import { TOKEN_BLOCKLIST_PREFIX } from '../config/index.ts';

const validClaims = {
  sub: 'user-1',
  jti: 'token-1',
  name: 'Test User',
  email: 'test@example.com',
  role: 'user',
  subscription: { plan: 'none', status: 'inactive' },
  iat: 1000,
};

const buildApp = () => {
  const app = express();
  app.use(cookieParser());
  app.get('/me', authenticate, (req, res) => {
    res.json(req.user);
  });
  app.use(errorHandler);
  return app;
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.exists.mockResolvedValue(0);
});

describe('authenticate', () => {
  it('rejects a request without the access token cookie', async () => {
    const response = await request(buildApp()).get('/me');

    expect(response.status).toBe(401);
  });

  it('rejects a token that fails verification', async () => {
    mocks.verifyAccessToken.mockRejectedValue(new Error('bad signature'));

    const response = await request(buildApp()).get('/me').set('Cookie', 'access_token=abc');

    expect(response.status).toBe(401);
  });

  it('rejects a token without a token id', async () => {
    mocks.verifyAccessToken.mockResolvedValue({ ...validClaims, jti: undefined });

    const response = await request(buildApp()).get('/me').set('Cookie', 'access_token=abc');

    expect(response.status).toBe(401);
  });

  it('rejects a token that was signed out (blocklisted)', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);
    mocks.exists.mockResolvedValue(1);

    const response = await request(buildApp()).get('/me').set('Cookie', 'access_token=abc');

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Token has been revoked');
  });

  it('accepts a valid token and exposes the user on the request', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);

    const response = await request(buildApp()).get('/me').set('Cookie', 'access_token=abc');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('user-1');
    expect(response.body.email).toBe('test@example.com');
    expect(mocks.exists).toHaveBeenCalledWith(`${TOKEN_BLOCKLIST_PREFIX}token-1`);
  });

  it('rejects a token issued before a password reset', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);
    mocks.get.mockResolvedValue('2000');

    const response = await request(buildApp()).get('/me').set('Cookie', 'access_token=abc');

    expect(response.status).toBe(401);
  });
});
