export const OIDC_ERRORS = {
  ACCESS_DENIED: 'access_denied',
  USER_ABORTED: 'End-user aborted interaction',
  UNHANDLED_PROMPT_PREFIX: 'Unhandled interaction prompt: ',
} as const;

export const OIDC_MESSAGES = {
  SESSION_EXPIRED:
    'Your authentication session has expired or is invalid. Please start over from the application.',
  INVALID_CREDENTIALS: 'Invalid email or password. Please try again.',
  REGISTRATION_FAILED: 'Registration failed. Please try again.',
} as const;

// The API Server is the only resource server. Tokens issued for it are JWTs.
export const API_RESOURCE = {
  INDICATOR: 'urn:netflix:api',
  SCOPE: 'api:access',
} as const;

export const OAUTH_ROUTES = {
  TOKEN: '/oauth/token',
  REVOCATION: '/oauth/revoke',
} as const;

// Redis key for access tokens that were signed out before they expired
export const TOKEN_BLOCKLIST_PREFIX = 'auth:token:blocklist:';
