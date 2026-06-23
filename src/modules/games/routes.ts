import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import {
  spinWheel,
  spinResult,
  getSpinStatus,
  getSpinHistory,
  getJackpotHistory,
  getRecentJackpots
} from './controller';

const router = express.Router();

// Existing spin wheel endpoint
router.post('/spin-wheel', authenticateUser, spinWheel);

// NEW: Jackpot machine endpoints
router.post('/spin-result', authenticateUser, spinResult);
router.get('/spin-status', authenticateUser, getSpinStatus);
router.get('/spin-history', authenticateUser, getSpinHistory);

router.get('/jackpot-history', authenticateUser, getJackpotHistory);
router.get('/recent-jackpots', getRecentJackpots); // Public endpoint for recent winners

export default router;