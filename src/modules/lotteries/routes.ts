import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { getAvailableLotteries, enterLottery, getRecentWinners, getLotteryParticipants} from './controller';

const router = express.Router();
router.get('/', authenticateUser, getAvailableLotteries);
router.post('/:id/enter', authenticateUser, enterLottery);

router.get('/recent-winners', authenticateUser, getRecentWinners);
router.get('/:id/participants', authenticateUser, getLotteryParticipants);


export default router;