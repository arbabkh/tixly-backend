import { PrismaClient } from '@prisma/client';
import admin from 'firebase-admin';

const prisma = new PrismaClient();

// Initialize Firebase Admin SDK
let firebaseApp: admin.app.App;

export class FCMService {
  
  /**
   * Initialize Firebase Admin SDK
   */
  static initialize() {
    try {
      if (!firebaseApp) {
        // Initialize with service account key
        const serviceAccount = {
          type: "service_account",
          project_id: process.env.FIREBASE_PROJECT_ID,
          private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
          private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          client_id: process.env.FIREBASE_CLIENT_ID,
          auth_uri: "https://accounts.google.com/o/oauth2/auth",
          token_uri: "https://oauth2.googleapis.com/token",
          auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
          client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
        };

        firebaseApp = admin.initializeApp({
          credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
          projectId: process.env.FIREBASE_PROJECT_ID
        });

        console.log('✅ Firebase Admin SDK initialized successfully');
      }
    } catch (error) {
      console.error('❌ Error initializing Firebase Admin SDK:', error);
      throw error;
    }
  }

  /**
   * Register or update user device for push notifications
   */
  static async registerDevice(userId: string, deviceData: {
    fcmToken: string;
    deviceType: 'MOBILE' | 'WEB' | 'TABLET';
    deviceId?: string;
    platform?: string;
    appVersion?: string;
  }) {
    try {
      // Check if device already exists
      const existingDevice = await prisma.userDevice.findUnique({
        where: { fcmToken: deviceData.fcmToken }
      });

      if (existingDevice) {
        // Update existing device
        const updatedDevice = await prisma.userDevice.update({
          where: { fcmToken: deviceData.fcmToken },
          data: {
            userId,
            deviceType: deviceData.deviceType,
            deviceId: deviceData.deviceId,
            platform: deviceData.platform,
            appVersion: deviceData.appVersion,
            isActive: true,
            lastUsed: new Date()
          }
        });

        console.log(`✅ Updated device registration for user ${userId}`);
        return updatedDevice;
      } else {
        // Create new device registration
        const newDevice = await prisma.userDevice.create({
          data: {
            userId,
            fcmToken: deviceData.fcmToken,
            deviceType: deviceData.deviceType,
            deviceId: deviceData.deviceId,
            platform: deviceData.platform,
            appVersion: deviceData.appVersion,
            isActive: true
          }
        });

        console.log(`✅ Registered new device for user ${userId}`);
        return newDevice;
      }
    } catch (error) {
      console.error('❌ Error registering device:', error);
      throw error;
    }
  }

  /**
   * Unregister device (mark as inactive)
   */
  static async unregisterDevice(fcmToken: string) {
    try {
      await prisma.userDevice.update({
        where: { fcmToken },
        data: { isActive: false }
      });

      console.log(`✅ Unregistered device with token: ${fcmToken.substring(0, 20)}...`);
    } catch (error) {
      console.error('❌ Error unregistering device:', error);
      throw error;
    }
  }

  /**
   * Send push notification to specific user
   */
  static async sendNotificationToUser(
    userId: string,
    notification: {
      title: string;
      body: string;
      imageUrl?: string;
      data?: Record<string, any>;
      type: string;
      category?: string;
      referenceId?: string;
      scheduledFor?: Date;
      expiresAt?: Date;
    }
  ) {
    try {
      // Check if user has push notifications enabled
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { pushNotificationsEnabled: true }
      });

      if (!user || !user.pushNotificationsEnabled) {
        console.log(`⚠️  Push notifications disabled for user ${userId}`);
        return [];
      }

      // Get user's active devices
      const devices = await prisma.userDevice.findMany({
        where: {
          userId,
          isActive: true
        }
      });

      if (devices.length === 0) {
        console.log(`⚠️  No active devices found for user ${userId}`);
        return [];
      }

      const results = [];

      for (const device of devices) {
        try {
          const result = await this.sendNotificationToDevice(device.fcmToken, {
            ...notification,
            userId,
            deviceId: device.id
          });
          results.push(result);
        } catch (error) {
          console.error(`❌ Failed to send notification to device ${device.id}:`, error);
          
          // Mark device as inactive if token is invalid
          if (error.code === 'messaging/registration-token-not-registered') {
            await this.unregisterDevice(device.fcmToken);
          }
        }
      }

      return results;
    } catch (error) {
      console.error('❌ Error sending notification to user:', error);
      throw error;
    }
  }

  /**
   * Send push notification to specific device
   */
  static async sendNotificationToDevice(
    fcmToken: string,
    notification: {
      title: string;
      body: string;
      imageUrl?: string;
      data?: Record<string, any>;
      type: string;
      category?: string;
      referenceId?: string;
      userId: string;
      deviceId?: string;
      scheduledFor?: Date;
      expiresAt?: Date;
    }
  ) {
    try {
      this.initialize();

      // Create notification record in database
      const notificationRecord = await prisma.pushNotification.create({
        data: {
          userId: notification.userId,
          deviceId: notification.deviceId,
          title: notification.title,
          body: notification.body,
          imageUrl: notification.imageUrl,
          data: notification.data || {},
          type: notification.type as any,
          category: notification.category,
          referenceId: notification.referenceId,
          scheduledFor: notification.scheduledFor,
          expiresAt: notification.expiresAt,
          status: 'PENDING'
        }
      });

      // Prepare FCM message
      const message: admin.messaging.Message = {
        token: fcmToken,
        notification: {
          title: notification.title,
          body: notification.body,
          imageUrl: notification.imageUrl
        },
        data: {
          notificationId: notificationRecord.id,
          type: notification.type,
          category: notification.category || '',
          referenceId: notification.referenceId || '',
          ...notification.data
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'tixly_notifications',
            priority: 'high',
            defaultSound: true,
            defaultVibrateTimings: true
          }
        },
        apns: {
          payload: {
            aps: {
              alert: {
                title: notification.title,
                body: notification.body
              },
              badge: 1,
              sound: 'default'
            }
          }
        },
        webpush: {
          notification: {
            title: notification.title,
            body: notification.body,
            icon: '/static/images/app-icon.png',
            image: notification.imageUrl
          }
        }
      };

      // Send notification via FCM
      const response = await admin.messaging().send(message);

      // Update notification record with success
      await prisma.pushNotification.update({
        where: { id: notificationRecord.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
          fcmMessageId: response,
          fcmResponse: { messageId: response }
        }
      });

      console.log(`✅ Notification sent successfully: ${response}`);
      return notificationRecord;

    } catch (error: any) {
      console.error('❌ Error sending FCM notification:', error);

      // Update notification record with error
      if (notification.userId) {
        await prisma.pushNotification.updateMany({
          where: {
            userId: notification.userId,
            status: 'PENDING',
            title: notification.title
          },
          data: {
            status: 'FAILED',
            errorMessage: error.message
          }
        });
      }

      throw error;
    }
  }

  /**
   * Send notification using template
   */
  static async sendTemplatedNotification(
    userId: string,
    templateName: string,
    variables: Record<string, any> = {},
    options: {
      referenceId?: string;
      scheduledFor?: Date;
      expiresAt?: Date;
    } = {}
  ) {
    try {
      // Get notification template
      const template = await prisma.notificationTemplate.findUnique({
        where: { name: templateName, isActive: true }
      });

      if (!template) {
        throw new Error(`Notification template '${templateName}' not found`);
      }

      // Replace template variables
      const title = this.replaceTemplateVariables(template.title, variables);
      const body = this.replaceTemplateVariables(template.body, variables);

      // Send notification
      return await this.sendNotificationToUser(userId, {
        title,
        body,
        imageUrl: template.imageUrl,
        type: template.type,
        category: template.category,
        referenceId: options.referenceId,
        scheduledFor: options.scheduledFor,
        expiresAt: options.expiresAt,
        data: variables
      });

    } catch (error) {
      console.error('❌ Error sending templated notification:', error);
      throw error;
    }
  }

  /**
   * Replace template variables in text
   */
  private static replaceTemplateVariables(text: string, variables: Record<string, any>): string {
    let result = text;
    
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      result = result.replace(new RegExp(placeholder, 'g'), String(value));
    }
    
    return result;
  }

  /**
   * Mark notification as delivered
   */
  static async markAsDelivered(notificationId: string) {
    try {
      await prisma.pushNotification.update({
        where: { id: notificationId },
        data: {
          status: 'DELIVERED',
          deliveredAt: new Date()
        }
      });
    } catch (error) {
      console.error('❌ Error marking notification as delivered:', error);
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string) {
    try {
      await prisma.pushNotification.update({
        where: { id: notificationId },
        data: {
          status: 'READ',
          readAt: new Date()
        }
      });
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
    }
  }

  /**
   * Mark notification as clicked
   */
  static async markAsClicked(notificationId: string) {
    try {
      await prisma.pushNotification.update({
        where: { id: notificationId },
        data: {
          status: 'CLICKED',
          clickedAt: new Date()
        }
      });
    } catch (error) {
      console.error('❌ Error marking notification as clicked:', error);
    }
  }

  /**
   * Get user's notification history
   */
  static async getUserNotifications(userId: string, limit: number = 50, offset: number = 0) {
    try {
      const notifications = await prisma.pushNotification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          device: {
            select: {
              deviceType: true,
              platform: true
            }
          }
        }
      });

      return notifications;
    } catch (error) {
      console.error('❌ Error fetching user notifications:', error);
      throw error;
    }
  }

  /**
   * Get notification statistics
   */
  static async getNotificationStats(userId?: string) {
    try {
      const where = userId ? { userId } : {};

      const stats = await prisma.pushNotification.groupBy({
        by: ['status'],
        where,
        _count: {
          id: true
        }
      });

      return stats.reduce((acc, stat) => {
        acc[stat.status.toLowerCase()] = stat._count.id;
        return acc;
      }, {} as Record<string, number>);
    } catch (error) {
      console.error('❌ Error fetching notification stats:', error);
      throw error;
    }
  }
}
