import { Router } from 'express';
import { authWebController } from './auth-web.controller.ts';
import { authRateLimiter } from '#middleware';

const router = Router();

// 1. Forgot Password Web Page & Submission
router.get('/forgot-password', authWebController.renderForgotPassword);
router.post('/forgot-password', authRateLimiter, authWebController.handleForgotPassword);

// 2. Reset Password Web Page & Submission
router.get('/reset-password/:token', authWebController.renderResetPassword);
router.post('/reset-password/:token', authRateLimiter, authWebController.handleResetPassword);

// 3. Email Verification Browser Link
router.get('/verify-email/:token', authWebController.handleVerifyEmail);

export const authWebRouter = router;
