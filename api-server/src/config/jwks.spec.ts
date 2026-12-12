import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { SignJWT, generateKeyPair, exportJWK, type JWK } from 'jose';
import { API_RESOURCE } from '../../../shared/constants/auth.constants.ts';

// Fake Redis: an in-memory map instead of a real server
const redisStore = vi.hoisted(() => new Map<string, string>());

vi.mock('./redis.ts', () => ({
  getRedisClient: () => ({
    get: async (key: string) => redisStore.get(key) ?? null,
    set: async (key: string, value: string) => {
      redisStore.set(key, value);
      return 'OK';
    },
  }),
}));

import { verifyAccessToken } from './jwks.ts';

type PrivateKey = Awaited<ReturnType<typeof generateKeyPair>>['privateKey'];

const ISSUER = 'http://localhost:3001';

const makeKeys = async (kid: string): Promise<{ jwk: JWK; privateKey: PrivateKey }> => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid, alg: 'RS256', use: 'sig' };
  return { jwk, privateKey };
};

interface TokenOptions {
  audience?: string;
  issuer?: string;
  expiresAt?: number | string;
  type?: string;
}

const signToken = (privateKey: PrivateKey, kid: string, options: TokenOptions = {}) =>
  new SignJWT({ name: 'Test User' })
    .setProtectedHeader({ alg: 'RS256', kid, typ: options.type ?? 'at+jwt' })
    .setSubject('user-1')
    .setJti('token-1')
    .setIssuer(options.issuer ?? ISSUER)
    .setAudience(options.audience ?? API_RESOURCE.INDICATOR)
    .setIssuedAt()
    .setExpirationTime(options.expiresAt ?? '15m')
    .sign(privateKey);

// The keys the fake Auth Server currently publishes
let servedKeys: JWK[] = [];

beforeEach(() => {
  redisStore.clear();
  servedKeys = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ keys: servedKeys }));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('verifyAccessToken', () => {
  it('accepts a valid token and caches the public keys', async () => {
    const { jwk, privateKey } = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(privateKey, 'key-1');

    const payload = await verifyAccessToken(token);
    await verifyAccessToken(token);

    expect(payload.sub).toBe('user-1');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects an expired token', async () => {
    const { jwk, privateKey } = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(privateKey, 'key-1', {
      expiresAt: Math.floor(Date.now() / 1000) - 60,
    });

    await expect(verifyAccessToken(token)).rejects.toThrow();
  });

  it('rejects a token for a different audience', async () => {
    const { jwk, privateKey } = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(privateKey, 'key-1', { audience: 'urn:someone:else' });

    await expect(verifyAccessToken(token)).rejects.toThrow();
  });

  it('rejects a token from a different issuer', async () => {
    const { jwk, privateKey } = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(privateKey, 'key-1', { issuer: 'http://evil.example' });

    await expect(verifyAccessToken(token)).rejects.toThrow();
  });

  it('rejects a token that is not an access token (for example an ID token)', async () => {
    const { jwk, privateKey } = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(privateKey, 'key-1', { type: 'JWT' });

    await expect(verifyAccessToken(token)).rejects.toThrow();
  });

  it('rejects a token signed with another key that claims the same key id', async () => {
    const { jwk } = await makeKeys('key-1');
    const rogue = await makeKeys('key-1');
    servedKeys = [jwk];
    const token = await signToken(rogue.privateKey, 'key-1');

    await expect(verifyAccessToken(token)).rejects.toThrow();
  });

  it('refetches the keys once when the Auth Server has rotated its key', async () => {
    const oldKey = await makeKeys('old');
    const newKey = await makeKeys('new');

    servedKeys = [oldKey.jwk];
    await verifyAccessToken(await signToken(oldKey.privateKey, 'old'));

    servedKeys = [newKey.jwk];
    const payload = await verifyAccessToken(await signToken(newKey.privateKey, 'new'));

    expect(payload.sub).toBe('user-1');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
