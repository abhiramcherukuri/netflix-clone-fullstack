import type { Request, Response, NextFunction } from 'express';
import type { AuthenticatedUser } from './auth.middleware.ts';
import { ForbiddenError, UnauthorizedError } from '../utils/index.ts';

/**
 * Lets the request through only for the given role. Use after authenticate.
 */
export const requireRole =
  (role: AuthenticatedUser['role']) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) throw new UnauthorizedError('Authentication required');
    if (req.user.role !== role) throw new ForbiddenError();
    next();
  };
