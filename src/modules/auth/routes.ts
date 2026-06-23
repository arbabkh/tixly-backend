import express from 'express';
import { 
  register, 
  login, 
  refreshToken, 
  verifyEmailOTP, 
  resendVerificationEmail,
  googleSignIn, 
  appleSignIn, 
  forgotPassword, 
  verifyPasswordResetOTP, 
  changePassword,
  logout
} from './controller';
import { authenticateUser } from '../../middlewares/auth';
import { authLimiter, strictLimiter } from '../../middlewares/rateLimiter';

const router = express.Router();

// Auth routes with rate limiting
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/refresh', refreshToken); // No rate limit on token refresh

// Email verification routes with strict rate limiting
router.post('/verify-email-otp', authLimiter, verifyEmailOTP);
router.post('/resend-verification-email', strictLimiter, resendVerificationEmail); // Strict: prevent spam

// Social auth routes
router.post('/google', authLimiter, googleSignIn);
router.post('/apple', authLimiter, appleSignIn);

// Password reset routes with strict rate limiting
router.post('/forgot-password', strictLimiter, forgotPassword); // Strict: prevent spam
router.post('/forgot-password/verify-otp', authLimiter, verifyPasswordResetOTP);
router.put('/change-password', authenticateUser, changePassword);
router.post('/logout', authenticateUser, logout);

export default router;