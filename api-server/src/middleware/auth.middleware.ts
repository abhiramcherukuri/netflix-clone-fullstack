import type { Request, Response, NextFunction } from 'express';
import type { JWTPayload } from 'jose';
import {
  verifyAccessToken,
  getRedisClient,
  COOKIE_NAMES,
  TOKEN_BLOCKLIST_PREFIX,
  REVOKED_BEFORE_PREFIX,
} from '../config/index.ts';
import { UnauthorizedError } from '../utils/index.ts';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  subscription: { plan: string; status: string };
  tokenId: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthenticatedUser;
  }
}

type AccessTokenClaims = JWTPayload &
  Pick<AuthenticatedUser, 'name' | 'email' | 'role' | 'subscription'>;

/**
 * Requires a valid access token in the httpOnly cookie. Sets req.user.
 */
export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const token: unknown = req.cookies?.[COOKIE_NAMES.ACCESS_TOKEN];
  if (typeof token !== 'string') {
    throw new UnauthorizedError('Authentication required');
  }

  let claims: AccessTokenClaims;
  try {
    claims = (await verifyAccessToken(token)) as AccessTokenClaims;
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }

  if (!claims.sub || !claims.jti) {
    throw new UnauthorizedError('Invalid token');
  }

  // Signed-out tokens stay valid until they expire, so check the Redis blocklist
  const isRevoked = await getRedisClient().exists(`${TOKEN_BLOCKLIST_PREFIX}${claims.jti}`);
  if (isRevoked) {
    throw new UnauthorizedError('Token has been revoked');
  }

  // A password reset rejects every token issued before it
  const revokedBefore = await getRedisClient().get(`${REVOKED_BEFORE_PREFIX}${claims.sub}`);
  if (revokedBefore && (claims.iat ?? 0) <= Number(revokedBefore)) {
    throw new UnauthorizedError('Token has been revoked');
  }

  req.user = {
    id: claims.sub,
    name: claims.name,
    email: claims.email,
    role: claims.role,
    subscription: claims.subscription,
    tokenId: claims.jti,
  };
  next();
};
