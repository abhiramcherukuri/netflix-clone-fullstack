import { describe, it, expect, vi } from 'vitest';
import type { KoaContextWithOIDC } from 'oidc-provider';

// The real provider loads signing keys and models that this middleware does not need
vi.mock('./provider.ts', () => ({
  OIDC_TOKEN_TTL_SECONDS: { ACCESS_TOKEN: 900, REFRESH_TOKEN: 604800 },
}));

import { tokenCookiesMiddleware, COOKIE_PATHS } from './token-cookies.ts';
import { COOKIE_NAMES } from '#config';

const tokenResponse = {
  access_token: 'the-access-token',
  refresh_token: 'the-refresh-token',
  id_token: 'the-id-token',
  token_type: 'Bearer',
  expires_in: 900,
};

const runTokenRoute = async () => {
  const set = vi.fn();
  const ctx = {
    oidc: { route: 'token' },
    status: 200,
    body: { ...tokenResponse },
    cookies: { set },
  };

  await tokenCookiesMiddleware(ctx as unknown as KoaContextWithOIDC, async () => {});

  return { body: ctx.body, set };
};

describe('tokenCookiesMiddleware', () => {
  it('returns a body without any token', async () => {
    const { body } = await runTokenRoute();

    expect(body).toEqual({ success: true, expiresIn: 900 });
  });

  it('sets the three cookies with the right protection', async () => {
    const { set } = await runTokenRoute();

    expect(set).toHaveBeenCalledTimes(3);
    expect(set).toHaveBeenCalledWith(
      COOKIE_NAMES.ACCESS_TOKEN,
      'the-access-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: COOKIE_PATHS.ROOT }),
    );
    expect(set).toHaveBeenCalledWith(
      COOKIE_NAMES.REFRESH_TOKEN,
      'the-refresh-token',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'strict',
        path: COOKIE_PATHS.REFRESH_TOKEN,
      }),
    );
    expect(set).toHaveBeenCalledWith(
      COOKIE_NAMES.CSRF_TOKEN,
      expect.any(String),
      expect.objectContaining({ httpOnly: false }),
    );
  });
});
