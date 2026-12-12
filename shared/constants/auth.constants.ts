// Values the Auth Server and the API Server must agree on
export const API_RESOURCE = {
  INDICATOR: 'urn:netflix:api',
  SCOPE: 'api:access',
} as const;

export const COOKIE_NAMES = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  CSRF_TOKEN: 'XSRF-TOKEN',
} as const;

export const CSRF_HEADER = 'X-XSRF-TOKEN';

// Redis key for access tokens that were signed out before they expired
export const TOKEN_BLOCKLIST_PREFIX = 'auth:token:blocklist:';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

// Redis key: access tokens issued before this time are no longer accepted
export const REVOKED_BEFORE_PREFIX = 'auth:revoked-before:';
