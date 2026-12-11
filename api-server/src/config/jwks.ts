import { createLocalJWKSet, jwtVerify, errors, type JSONWebKeySet, type JWTPayload } from 'jose';
import { env } from './env.ts';
import { getRedisClient } from './redis.ts';
import { API_RESOURCE } from '../../../shared/constants/auth.constants.ts';

const JWKS_CACHE_KEY = 'api:cache:auth:jwks';
const JWKS_CACHE_TTL_SECONDS = 24 * 60 * 60;

const fetchJwks = async (): Promise<JSONWebKeySet> => {
  const response = await fetch(env.AUTH_SERVER_JWKS_URL);
  if (!response.ok) {
    throw new Error(`JWKS request failed with status ${response.status}`);
  }

  const jwks = (await response.json()) as JSONWebKeySet;
  await getRedisClient().set(JWKS_CACHE_KEY, JSON.stringify(jwks), {
    EX: JWKS_CACHE_TTL_SECONDS,
  });
  return jwks;
};

const loadJwks = async (): Promise<JSONWebKeySet> => {
  const cached = await getRedisClient().get(JWKS_CACHE_KEY);
  return cached ? (JSON.parse(cached) as JSONWebKeySet) : fetchJwks();
};

const verifyWith = async (token: string, jwks: JSONWebKeySet): Promise<JWTPayload> => {
  const { payload } = await jwtVerify(token, createLocalJWKSet(jwks), {
    issuer: env.AUTH_OIDC_ISSUER,
    audience: API_RESOURCE.INDICATOR,
    algorithms: ['RS256'],
    typ: 'at+jwt',
  });
  return payload;
};

/**
 * Checks signature, issuer, audience, type and expiry using the cached public keys.
 */
export const verifyAccessToken = async (token: string): Promise<JWTPayload> => {
  try {
    return await verifyWith(token, await loadJwks());
  } catch (error) {
    // The Auth Server may have a new signing key: refetch once and try again
    if (!(error instanceof errors.JWKSNoMatchingKey)) throw error;
    return verifyWith(token, await fetchJwks());
  }
};
