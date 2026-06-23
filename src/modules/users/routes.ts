import express from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { upload } from '../../middlewares/upload';
import { adWatchLimiter } from '../../middlewares/rateLimiter';
import { checkDailyReward, createAdViewAndReward, fetchUserProfile} from './controller';
import { getDetailedProfile, getUserHistory} from './controller';
import { getUserAdHistory, getUserLotteryHistory, getUserRewardHistory } from './controller';
import { updateUsername, updatePassword } from './controller';
import { updateAvatar } from './controller';
import { getNotificationPreferences, updateNotificationPreferences, updateEmailNotifications, updatePushNotifications } from './controller';
import { getAccountDeletionInfo, deleteUserAccount } from './controller';
import { convertTicketsToGems, getTicketConversionInfo } from './controller';

const router = express.Router();
router.get('/profile', authenticateUser, fetchUserProfile);
router.get('/detailed-profile', authenticateUser, getDetailedProfile);
router.get('/daily-check', authenticateUser, checkDailyReward);
router.get('/history', authenticateUser, getUserHistory);
router.get('/ad-history', authenticateUser, getUserAdHistory);
router.get('/lottery-history', authenticateUser, getUserLotteryHistory);
router.get('/reward-history', authenticateUser, getUserRewardHistory);
router.post('/ad-view', authenticateUser, adWatchLimiter, createAdViewAndReward);
router.patch('/username', authenticateUser, updateUsername);
router.patch('/password', authenticateUser, updatePassword);
router.post('/avatar', authenticateUser, upload.single('avatar'), updateAvatar);

// Notification preferences routes
router.get('/notification-preferences', authenticateUser, getNotificationPreferences);
router.patch('/notification-preferences', authenticateUser, updateNotificationPreferences);
router.patch('/notifications/email', authenticateUser, updateEmailNotifications);
router.patch('/notifications/push', authenticateUser, updatePushNotifications);

// Account deletion routes (Apple requirement)
router.get('/account-deletion-info', authenticateUser, getAccountDeletionInfo);
router.delete('/account', authenticateUser, deleteUserAccount);

// Ticket conversion routes
router.get('/ticket-conversion-info', authenticateUser, getTicketConversionInfo);
router.post('/convert-tickets', authenticateUser, convertTicketsToGems);

export default router;