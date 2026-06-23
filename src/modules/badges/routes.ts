import { Router } from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { BadgeController } from './controller';

const router = Router();

/**
 * Badge routes
 * All routes require authentication
 */

// GET /api/badges/gallery - Get badge gallery grouped by category
router.get('/gallery', authenticateUser, BadgeController.getBadgeGallery);

// GET /api/badges/user - Get all user badges with progress
router.get('/user', authenticateUser, BadgeController.getUserBadges);

// GET /api/badges/stats - Get badge statistics
router.get('/stats', authenticateUser, BadgeController.getBadgeStats);

// POST /api/badges/check-progress - Manually trigger badge progress check
router.post('/check-progress', authenticateUser, BadgeController.checkBadgeProgress);

// GET /api/badges/:badgeId - Get specific badge details
router.get('/:badgeId', authenticateUser, BadgeController.getBadgeDetails);

// POST /api/badges/:badgeId/claim - Claim badge reward
router.post('/:badgeId/claim', authenticateUser, BadgeController.claimBadgeReward);

export default router;
