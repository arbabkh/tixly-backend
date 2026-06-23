import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { strictLimiter } from '../../middlewares/rateLimiter';
import {
  generateInviteCode,
  getMyInviteCode,
  getReferralStats,
  getReferralList,
  applyInviteCode,
  validateInviteCode,
} from './controller';

const router = express.Router();

/**
 * Authenticated Routes
 */

// Generate a new invite code
router.post('/generate-code', authenticateUser, generateInviteCode);

// Apply an invite code to user's account (after signup)
router.post('/apply-code', strictLimiter, authenticateUser, applyInviteCode);

// Get user's current invite code
router.get('/my-code', authenticateUser, getMyInviteCode);

// Get referral statistics
router.get('/stats', authenticateUser, getReferralStats);

// Get list of referrals
router.get('/referrals', authenticateUser, getReferralList);

/**
 * Public Routes
 */

// Validate an invite code (no auth required)
router.get('/validate/:code', validateInviteCode);

export default router;

