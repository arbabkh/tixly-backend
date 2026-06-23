import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { getAdMissions, claimAdMilestone } from './controller';

const router = express.Router();

router.get('/missions', authenticateUser, getAdMissions);
router.post('/missions/:milestoneViews/claim', authenticateUser, claimAdMilestone);

export default router;
