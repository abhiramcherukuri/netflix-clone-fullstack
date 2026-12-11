import { randomBytes } from 'node:crypto';
import type { KoaContextWithOIDC } from 'oidc-provider';
import { env, getRedisClient } from '#config';
import { OIDC_TOKEN_TTL_SECONDS } from './provider.ts';
import { TOKEN_BLOCKLIST_PREFIX } from './oauth.constants.ts';

export const COOKIE_NAMES = {
  ACCESS_TOKEN: 'access_token',
  REFRESH_TOKEN: 'refresh_token',
  CSRF_TOKEN: 'XSRF-TOKEN',
} as const;

export const COOKIE_PATHS = {
  ROOT: '/',
  // The browser only sends this cookie to /oauth/token and /oauth/revoke
  REFRESH_TOKEN: '/oauth',
} as const;

const CSRF_TOKEN_BYTES = 32;
const MS_PER_SECOND = 1000;

const cookieBase = {
  secure: env.NODE_ENV === 'production',
  signed: false,
  overwrite: true,
} as const;

interface TokenResponseBody {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
}

const setTokenCookies = (ctx: KoaContextWithOIDC, body: TokenResponseBody): void => {
  ctx.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, body.access_token, {
    ...cookieBase,
    httpOnly: true,
    sameSite: 'lax',
    path: COOKIE_PATHS.ROOT,
    maxAge: (body.expires_in ?? OIDC_TOKEN_TTL_SECONDS.ACCESS_TOKEN) * MS_PER_SECOND,
  });

  if (body.refresh_token) {
    ctx.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, body.refresh_token, {
      ...cookieBase,
      httpOnly: true,
      sameSite: 'strict',
      path: COOKIE_PATHS.REFRESH_TOKEN,
      maxAge: OIDC_TOKEN_TTL_SECONDS.REFRESH_TOKEN * MS_PER_SECOND,
    });
  }

  // Readable by Angular on purpose: it copies this value into the X-XSRF-TOKEN header
  ctx.cookies.set(COOKIE_NAMES.CSRF_TOKEN, randomBytes(CSRF_TOKEN_BYTES).toString('hex'), {
    ...cookieBase,
    httpOnly: false,
    sameSite: 'lax',
    path: COOKIE_PATHS.ROOT,
    maxAge: OIDC_TOKEN_TTL_SECONDS.REFRESH_TOKEN * MS_PER_SECOND,
  });
};

const clearTokenCookies = (ctx: KoaContextWithOIDC): void => {
  // The path must match the one used when the cookie was set
  ctx.cookies.set(COOKIE_NAMES.ACCESS_TOKEN, null, { ...cookieBase, path: COOKIE_PATHS.ROOT });
  ctx.cookies.set(COOKIE_NAMES.REFRESH_TOKEN, null, {
    ...cookieBase,
    path: COOKIE_PATHS.REFRESH_TOKEN,
  });
  ctx.cookies.set(COOKIE_NAMES.CSRF_TOKEN, null, { ...cookieBase, path: COOKIE_PATHS.ROOT });
};

// A signed-out JWT stays valid until it expires, so remember its id until then
const blocklistAccessToken = async (ctx: KoaContextWithOIDC): Promise<void> => {
  const token = ctx.cookies.get(COOKIE_NAMES.ACCESS_TOKEN, { signed: false });
  if (!token) return;

  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as {
      jti?: string;
      exp?: number;
    };
    const secondsLeft = (payload.exp ?? 0) - Math.floor(Date.now() / MS_PER_SECOND);

    if (payload.jti && secondsLeft > 0) {
      await getRedisClient().set(`${TOKEN_BLOCKLIST_PREFIX}${payload.jti}`, '1', {
        EX: secondsLeft,
      });
    }
  } catch {
    // Malformed cookie: there is nothing to blocklist
  }
};

/**
 * Runs after oidc-provider has built its response:
 * - token: move the tokens into httpOnly cookies and return a body without tokens
 * - failed refresh: drop the stale cookies
 * - revocation (sign-out): blocklist the access token and clear the cookies
 */
export const tokenCookiesMiddleware = async (
  ctx: KoaContextWithOIDC,
  next: () => Promise<void>,
): Promise<void> => {
  await next();

  if (ctx.oidc?.route === 'revocation') {
    await blocklistAccessToken(ctx);
    clearTokenCookies(ctx);
    return;
  }

  if (ctx.oidc?.route !== 'token') return;

  if (ctx.status !== 200) {
    if (ctx.oidc.params?.grant_type === 'refresh_token') clearTokenCookies(ctx);
    return;
  }

  const body = ctx.body as TokenResponseBody | undefined;
  if (!body?.access_token) return;

  setTokenCookies(ctx, body);
  ctx.body = { success: true, expiresIn: body.expires_in };
};
