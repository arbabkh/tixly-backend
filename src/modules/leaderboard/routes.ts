import express from 'express';
import { getLeaderboard, getLeaderboardStats, getTopPerformers } from './controller';
import { authenticateUser } from '../../middlewares/auth';

const router = express.Router();

// Get main leaderboard with rankings
// Query params: period (all-time, weekly, daily), limit (default 50)
router.get('/', authenticateUser, getLeaderboard);

// Get overall platform and user stats
router.get('/stats', authenticateUser, getLeaderboardStats);

// Get top performers by category
// Query params: category (total, ads, tickets, gems), period (all-time, weekly)
router.get('/top', authenticateUser, getTopPerformers);
router.get('/top/:category', authenticateUser, getTopPerformers);

export default router;
