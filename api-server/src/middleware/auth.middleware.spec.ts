import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Request, Response } from 'express';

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

const run = async (token?: string) => {
  const req = { cookies: token ? { access_token: token } : {} } as unknown as Request;
  const next = vi.fn();

  await authenticate(req, {} as Response, next);

  return { req, next };
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.exists.mockResolvedValue(0);
});

describe('authenticate', () => {
  it('rejects a request without the access token cookie', async () => {
    await expect(run()).rejects.toThrow('Authentication required');
  });

  it('rejects a token that fails verification', async () => {
    mocks.verifyAccessToken.mockRejectedValue(new Error('bad signature'));

    await expect(run('abc')).rejects.toThrow('Invalid or expired token');
  });

  it('rejects a token without a token id', async () => {
    mocks.verifyAccessToken.mockResolvedValue({ ...validClaims, jti: undefined });

    await expect(run('abc')).rejects.toThrow('Invalid token');
  });

  it('rejects a token that was signed out (blocklisted)', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);
    mocks.exists.mockResolvedValue(1);

    await expect(run('abc')).rejects.toThrow('Token has been revoked');
  });

  it('rejects a token issued before a password reset', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);
    mocks.get.mockResolvedValue('2000');

    await expect(run('abc')).rejects.toThrow('Token has been revoked');
  });

  it('accepts a valid token and exposes the user on the request', async () => {
    mocks.verifyAccessToken.mockResolvedValue(validClaims);

    const { req, next } = await run('abc');

    expect(next).toHaveBeenCalledOnce();
    expect(req.user?.id).toBe('user-1');
    expect(req.user?.email).toBe('test@example.com');
    expect(mocks.exists).toHaveBeenCalledWith(`${TOKEN_BLOCKLIST_PREFIX}token-1`);
  });
});
