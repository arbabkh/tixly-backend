import express from 'express';
import { watchAd, getTickets } from './controller';
import { adWatchLimiter } from '../../middlewares/rateLimiter';

const router = express.Router();

router.post('/watch', adWatchLimiter, watchAd);
router.get('/', getTickets);

export default router;