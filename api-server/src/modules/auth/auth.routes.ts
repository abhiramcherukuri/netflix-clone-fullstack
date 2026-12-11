import { Router } from 'express';
import { authenticate } from '../../middleware/index.ts';
import { authController } from './auth.controller.ts';

const router = Router();

router.get('/me', authenticate, authController.me);

export const authRouter = router;
