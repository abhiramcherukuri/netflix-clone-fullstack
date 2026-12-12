import { describe, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import { refreshTokenFromCookie } from './refresh-cookie.ts';
import { COOKIE_NAMES } from '#config';

const run = (path: string, body: Record<string, string>, csrfToken?: string) => {
  const req = {
    path,
    body,
    cookies: csrfToken ? { [COOKIE_NAMES.CSRF_TOKEN]: csrfToken, refresh_token: 'the-token' } : {},
    get: () => csrfToken,
  };
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();

  refreshTokenFromCookie(req as unknown as Request, res as unknown as Response, next);

  return { req, res, next };
};

describe('refreshTokenFromCookie', () => {
  it.each(['/oauth/revoke', '/oauth/revoke/', '/OAuth/Revoke'])(
    'rejects %s without the XSRF header',
    (path) => {
      const { res, next } = run(path, { client_id: 'x' });

      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    },
  );

  it('takes the refresh token from its cookie when the XSRF header matches', () => {
    const { req, next } = run('/oauth/token', { grant_type: 'refresh_token' }, 'abc');

    expect(req.body['refresh_token']).toBe('the-token');
    expect(next).toHaveBeenCalledOnce();
  });
});
