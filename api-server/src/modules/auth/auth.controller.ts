import type { Request, Response } from 'express';
import { UnauthorizedError } from '../../utils/index.ts';

export const authController = {
  /**
   * GET /api/v1/auth/me
   */
  me: (req: Request, res: Response): void => {
    if (!req.user) throw new UnauthorizedError('Authentication required');

    const { id, name, email, role, subscription } = req.user;
    res.status(200).json({ success: true, data: { id, name, email, role, subscription } });
  },
};
