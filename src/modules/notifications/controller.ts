import { Request, Response } from 'express';
import { FCMService } from '../../services/fcmService';
import jwt from 'jsonwebtoken';

const ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET!;

// Helper function to extract user ID from token
const getUserIdFromToken = (req: Request): string => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];
  
  if (!token) {
    throw new Error('No token provided');
  }
  
  const decoded = jwt.verify(token, ACCESS_SECRET) as any;
  return decoded.userId;
};

// USER ENDPOINTS

/**
 * Register user device for push notifications
 */
export const registerDevice = async (req: Request, res: Response) => {
  try {
    const userId = getUserIdFromToken(req);
    const { fcmToken, deviceType, deviceId, platform, appVersion } = req.body;
    
    if (!fcmToken || !deviceType) {
      return res.status(400).json({
        success: false,
        error: 'FCM token and device type are required'
      });
    }
    
    const device = await FCMService.registerDevice(userId, {
      fcmToken,
      deviceType,
      deviceId,
      platform,
      appVersion
    });
    
    res.json({
      success: true,
      message: 'Device registered successfully',
      device: {
        id: device.id,
        deviceType: device.deviceType,
        platform: device.platform,
        isActive: device.isActive
      }
    });
  } catch (error: any) {
    console.error('Error registering device:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to register device'
    });
  }
};

/**
 * Unregister user device
 */
export const unregisterDevice = async (req: Request, res: Response) => {
  try {
    const { fcmToken } = req.body;
    
    if (!fcmToken) {
      return res.status(400).json({
        success: false,
        error: 'FCM token is required'
      });
    }
    
    await FCMService.unregisterDevice(fcmToken);
    
    res.json({
      success: true,
      message: 'Device unregistered successfully'
    });
  } catch (error: any) {
    console.error('Error unregistering device:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to unregister device'
    });
  }
};

/**
 * Get user's notification history
 */
export const getUserNotifications = async (req: Request, res: Response) => {
  try {
    const userId = getUserIdFromToken(req);
    const { limit = 50, offset = 0 } = req.query;
    
    const notifications = await FCMService.getUserNotifications(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );
    
    res.json({
      success: true,
      notifications: notifications.map(notification => ({
        id: notification.id,
        title: notification.title,
        body: notification.body,
        imageUrl: notification.imageUrl,
        type: notification.type,
        category: notification.category,
        status: notification.status,
        createdAt: notification.createdAt,
        readAt: notification.readAt,
        clickedAt: notification.clickedAt,
        data: notification.data
      }))
    });
  } catch (error: any) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch notifications'
    });
  }
};

/**
 * Mark notification as read
 */
export const markAsRead = async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.params;
    
    await FCMService.markAsRead(notificationId);
    
    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error: any) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to mark notification as read'
    });
  }
};

/**
 * Mark notification as clicked
 */
export const markAsClicked = async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.params;
    
    await FCMService.markAsClicked(notificationId);
    
    res.json({
      success: true,
      message: 'Notification marked as clicked'
    });
  } catch (error: any) {
    console.error('Error marking notification as clicked:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to mark notification as clicked'
    });
  }
};

/**
 * Get user's notification statistics
 */
export const getUserNotificationStats = async (req: Request, res: Response) => {
  try {
    const userId = getUserIdFromToken(req);
    
    const stats = await FCMService.getNotificationStats(userId);
    
    res.json({
      success: true,
      stats
    });
  } catch (error: any) {
    console.error('Error fetching notification stats:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch notification statistics'
    });
  }
};

// ADMIN ENDPOINTS

/**
 * Send notification to specific user (Admin only)
 */
export const sendNotificationToUser = async (req: Request, res: Response) => {
  try {
    const { userId, title, body, imageUrl, type, category, referenceId, data } = req.body;
    
    if (!userId || !title || !body || !type) {
      return res.status(400).json({
        success: false,
        error: 'User ID, title, body, and type are required'
      });
    }
    
    const results = await FCMService.sendNotificationToUser(userId, {
      title,
      body,
      imageUrl,
      type,
      category,
      referenceId,
      data
    });
    
    res.json({
      success: true,
      message: `Notification sent to ${results.length} device(s)`,
      results: results.length
    });
  } catch (error: any) {
    console.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send notification'
    });
  }
};

/**
 * Send templated notification (Admin only)
 */
export const sendTemplatedNotification = async (req: Request, res: Response) => {
  try {
    const { userId, templateName, variables, referenceId } = req.body;
    
    if (!userId || !templateName) {
      return res.status(400).json({
        success: false,
        error: 'User ID and template name are required'
      });
    }
    
    const results = await FCMService.sendTemplatedNotification(
      userId,
      templateName,
      variables || {},
      { referenceId }
    );
    
    res.json({
      success: true,
      message: `Templated notification sent to ${results.length} device(s)`,
      results: results.length
    });
  } catch (error: any) {
    console.error('Error sending templated notification:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send templated notification'
    });
  }
};

/**
 * Get all notification statistics (Admin only)
 */
export const getAllNotificationStats = async (req: Request, res: Response) => {
  try {
    const stats = await FCMService.getNotificationStats();
    
    res.json({
      success: true,
      stats
    });
  } catch (error: any) {
    console.error('Error fetching all notification stats:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch notification statistics'
    });
  }
};

/**
 * Test notification endpoint (Admin only)
 */
export const testNotification = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }
    
    const results = await FCMService.sendNotificationToUser(userId, {
      title: '🧪 Test Notification',
      body: 'This is a test notification from Tixly!',
      type: 'SYSTEM_ANNOUNCEMENT',
      category: 'test',
      data: {
        isTest: true,
        timestamp: new Date().toISOString()
      }
    });
    
    res.json({
      success: true,
      message: `Test notification sent to ${results.length} device(s)`,
      results: results.length
    });
  } catch (error: any) {
    console.error('Error sending test notification:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to send test notification'
    });
  }
};
