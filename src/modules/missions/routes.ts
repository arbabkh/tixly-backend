import express from 'express';
import { getMissions, claimMission, updateProgress, getDailyStats, getBadgeProgress } from './controller';
import { authenticateUser } from '../../middlewares/auth';

const router = express.Router();

router.get('/', authenticateUser, getMissions);
router.post('/claim', authenticateUser, claimMission);
if (process.env.NODE_ENV !== 'production') {
  router.post('/progress', authenticateUser, updateProgress);
}
router.get('/daily-stats', authenticateUser, getDailyStats);
router.get('/badge-progress', authenticateUser, getBadgeProgress);

export default router;