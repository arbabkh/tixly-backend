import { Router } from 'express';
import { GiftCardController } from './controller';
import { authenticateUser } from '../../middlewares/auth';
import { authenticateAdmin } from '../../middlewares/admin';

const router = Router();

router.get('/claimed', authenticateUser, GiftCardController.getUserClaimedCards);
router.post('/:giftCardId/redeem', authenticateUser, GiftCardController.redeemGiftCard);
router.get('/history', authenticateUser, GiftCardController.getRedemptionHistory);

router.get('/stats', authenticateAdmin, GiftCardController.getStatistics);
router.post('/admin/add', authenticateAdmin, GiftCardController.addGiftCards);

export default router;
