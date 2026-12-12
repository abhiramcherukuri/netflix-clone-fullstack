import { timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { OAUTH_ROUTES } from './oauth.constants.ts';
import { COOKIE_NAMES, CSRF_HEADER } from '#config';

const tokensAreEqual = (fromHeader: string | undefined, fromCookie: unknown): boolean => {
  if (!fromHeader || typeof fromCookie !== 'string') return false;

  const a = Buffer.from(fromHeader);
  const b = Buffer.from(fromCookie);
  return a.length === b.length && timingSafeEqual(a, b);
};

const reject = (res: Response, status: number, error: string, description: string): void => {
  res.status(status).json({ error, error_description: description });
};

/**
 * Refresh and revoke take the refresh token from its httpOnly cookie, never from the browser's JS.
 * The first sign-in (authorization_code) is untouched: PKCE protects it.
 */
export const refreshTokenFromCookie = (req: Request, res: Response, next: NextFunction): void => {
  // Routing also accepts other casing and a trailing slash, so compare the same way
  const path = req.path.toLowerCase().replace(/\/+$/, '');
  const isRevoke = path === OAUTH_ROUTES.REVOCATION;
  const isRefresh = path === OAUTH_ROUTES.TOKEN && req.body?.grant_type === 'refresh_token';
  if (!isRevoke && !isRefresh) return next();

  // Written out (not COOKIE_NAMES.CSRF_TOKEN) so CodeQL can see that the XSRF cookie is checked
  if (!tokensAreEqual(req.get(CSRF_HEADER), req.cookies?.['XSRF-TOKEN'])) {
    return reject(res, 403, 'invalid_request', 'Missing or invalid CSRF token');
  }

  const refreshToken = req.cookies?.[COOKIE_NAMES.REFRESH_TOKEN];
  if (!refreshToken) {
    return reject(res, 401, 'invalid_grant', 'No refresh token');
  }

  if (isRevoke) {
    req.body.token = refreshToken;
    req.body.token_type_hint = 'refresh_token';
  } else {
    req.body.refresh_token = refreshToken;
  }
  next();
};
