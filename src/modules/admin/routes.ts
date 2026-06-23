import express from 'express';
import { loginAdmin, getAllWithdrawals, approveWithdrawal, getDashboardStats} from './controller';
import { getAllUsers, toggleBanUser, deleteUser, createUser, updateUserBalance, getUserBadgeProgress, bulkBanUsers, bulkDeleteUsers } from './controller';
import { rejectWithdrawal, markWithdrawalAsPaid } from './controller';
import { getSettings, updateSetting, bulkUpdateSettings } from './controller';
import { getRooms, getRoomById, createRoom, updateRoom, deleteRoom } from './controller';
import { getAllLotteries, completeLottery, cancelLottery, enterLottery } from './controller';
import { authenticateAdmin } from '../../middlewares/admin';
import { authenticateUser } from '../../middlewares/auth';
import { getUsersHistory, getUsersHistoryAdmin, getTicketStats, getUserDetails } from './controller';
import { getAllBadges, getAllMissions, getBadgesMissionsStats, toggleBadge, toggleMission } from './controller';
import { sendNotification, broadcastNotification, getNotificationHistory, getNotificationStats, getNotificationTemplates } from './controller';
import { getAllPackages, createPackage, updatePackage, deletePackage, togglePackageStatus, getGiftCardHistory } from './controller';
import { getAuditLogs, getAuditLogStats, getAnalytics } from './controller';
import { getEconomics, updateEconomics } from './economicsController';
import { adminTriggerJackpot } from '../games/controller';

const router = express.Router();

router.post('/login', loginAdmin);
router.get('/withdrawals', authenticateAdmin, getAllWithdrawals);
router.post('/withdrawals/:id/approve', authenticateAdmin, approveWithdrawal);
router.get('/stats', authenticateAdmin, getDashboardStats);

router.get('/users', authenticateAdmin, getAllUsers);
router.get('/users/:id/details', authenticateAdmin, getUserDetails);
router.get('/users/:userId/badge-progress', authenticateAdmin, getUserBadgeProgress);
router.post('/users/:id/ban', authenticateAdmin, toggleBanUser);
router.delete('/users/:id', authenticateAdmin, deleteUser);
router.post('/users', authenticateAdmin, createUser);
router.put('/users/:id/balance', authenticateAdmin, updateUserBalance);

// 🔄 Bulk user actions
router.post('/users/bulk/ban', authenticateAdmin, bulkBanUsers);
router.post('/users/bulk/delete', authenticateAdmin, bulkDeleteUsers);
router.get('/user/history', authenticateUser, getUsersHistory);
router.get('/user/:id/history', authenticateAdmin, getUsersHistoryAdmin);

router.post('/withdrawals/:id/reject', authenticateAdmin, rejectWithdrawal);
router.post('/withdrawals/:id/paid', authenticateAdmin, markWithdrawalAsPaid);

router.get('/settings', authenticateAdmin, getSettings);
router.post('/settings', authenticateAdmin, updateSetting);
router.post('/settings/bulk', authenticateAdmin, bulkUpdateSettings);

router.get('/rooms', authenticateAdmin, getRooms);
router.get('/rooms/:id', authenticateAdmin, getRoomById);
router.post('/rooms', authenticateAdmin, createRoom);
router.put('/rooms/:id', authenticateAdmin, updateRoom);
router.delete('/rooms/:id', authenticateAdmin, deleteRoom);

router.get('/lotteries', authenticateAdmin, getAllLotteries);
router.post('/lotteries/:id/complete', authenticateAdmin, completeLottery);
router.post('/lotteries/:id/cancel', authenticateAdmin, cancelLottery);

router.get('/tickets/stats', authenticateAdmin, getTicketStats);

router.get('/badges', authenticateAdmin, getAllBadges);
router.get('/missions', authenticateAdmin, getAllMissions);
router.get('/badges-missions/stats', authenticateAdmin, getBadgesMissionsStats);
router.patch('/badges/:id/toggle', authenticateAdmin, toggleBadge);
router.patch('/missions/:id/toggle', authenticateAdmin, toggleMission);

// Notification routes
router.post('/notifications/send', authenticateAdmin, sendNotification);
router.post('/notifications/broadcast', authenticateAdmin, broadcastNotification);
router.get('/notifications/history', authenticateAdmin, getNotificationHistory);
router.get('/notifications/stats', authenticateAdmin, getNotificationStats);
router.get('/notifications/templates', authenticateAdmin, getNotificationTemplates);

// Package management routes
router.get('/packages', authenticateAdmin, getAllPackages);
router.post('/packages', authenticateAdmin, createPackage);
router.put('/packages/:id', authenticateAdmin, updatePackage);
router.delete('/packages/:id', authenticateAdmin, deletePackage);
router.patch('/packages/:id/toggle', authenticateAdmin, togglePackageStatus);

// Gift card claim / redemption history
router.get('/gift-cards/history', authenticateAdmin, getGiftCardHistory);

// 📊 Audit log routes
router.get('/audit-logs', authenticateAdmin, getAuditLogs);
router.get('/audit-logs/stats', authenticateAdmin, getAuditLogStats);

// 📈 Analytics routes
router.get('/analytics', authenticateAdmin, getAnalytics);

// 💰 Reward economics (eCPM → ticket thresholds)
router.get('/economics', authenticateAdmin, getEconomics);
router.put('/economics', authenticateAdmin, updateEconomics);
router.post('/users/jackpot', authenticateAdmin, adminTriggerJackpot);

export default router;
