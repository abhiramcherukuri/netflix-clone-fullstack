import { timingSafeEqual } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { COOKIE_NAMES, CSRF_HEADER } from '../config/index.ts';
import { ForbiddenError } from '../utils/index.ts';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const tokensMatch = (fromHeader: string | undefined, fromCookie: unknown): boolean => {
  if (!fromHeader || typeof fromCookie !== 'string') return false;

  const a = Buffer.from(fromHeader);
  const b = Buffer.from(fromCookie);
  return a.length === b.length && timingSafeEqual(a, b);
};

/**
 * Double-submit CSRF check: on changing requests the X-XSRF-TOKEN header
 * must equal the XSRF-TOKEN cookie.
 */
export const verifyCsrf = (req: Request, _res: Response, next: NextFunction): void => {
  if (SAFE_METHODS.has(req.method)) return next();

  if (!tokensMatch(req.get(CSRF_HEADER), req.cookies?.[COOKIE_NAMES.CSRF_TOKEN])) {
    throw new ForbiddenError('Invalid or missing CSRF token');
  }
  next();
};
