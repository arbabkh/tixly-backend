import { Router } from 'express';
import { authenticateUser } from '../../middlewares/auth';
import { authenticateAdmin } from '../../middlewares/admin';
import {
  registerDevice,
  unregisterDevice,
  getUserNotifications,
  markAsRead,
  markAsClicked,
  getUserNotificationStats,
  sendNotificationToUser,
  sendTemplatedNotification,
  getAllNotificationStats,
  testNotification
} from './controller';

const router = Router();

// USER ROUTES (require authentication)
router.post('/register-device', authenticateUser, registerDevice);
router.post('/unregister-device', authenticateUser, unregisterDevice);
router.get('/history', authenticateUser, getUserNotifications);
router.post('/:notificationId/read', authenticateUser, markAsRead);
router.post('/:notificationId/clicked', authenticateUser, markAsClicked);
router.get('/stats', authenticateUser, getUserNotificationStats);

// ADMIN ROUTES (require admin authentication)
router.post('/admin/send', authenticateAdmin, sendNotificationToUser);
router.post('/admin/send-template', authenticateAdmin, sendTemplatedNotification);
router.get('/admin/stats', authenticateAdmin, getAllNotificationStats);
router.post('/admin/test', authenticateAdmin, testNotification);

export default router;
