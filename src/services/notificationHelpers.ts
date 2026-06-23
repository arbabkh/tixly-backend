import { FCMService } from './fcmService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class NotificationHelpers {
  
  /**
   * Send lottery win notification
   */
  static async notifyLotteryWin(userId: string, winAmount: number, roomType: string, lotteryId?: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true }
      });

      if (!user) return;

      await FCMService.sendTemplatedNotification(
        userId,
        'lottery_win',
        {
          username: user.username,
          amount: winAmount,
          roomType: roomType
        },
        {
          referenceId: lotteryId
        }
      );

      console.log(`🔔 Lottery win notification sent to ${user.username}`);
    } catch (error) {
      console.error('❌ Error sending lottery win notification:', error);
    }
  }

  /**
   * Send lottery draw reminder
   */
  static async notifyLotteryDrawSoon(roomType: string, timeRemaining: string, lotteryId?: string) {
    try {
      // Get all users who have entries in this lottery
      const participants = await prisma.lotteryEntry.findMany({
        where: {
          instance: {
            room: {
              name: roomType // Using name instead of type based on schema
            }
          }
        },
        include: {
          user: {
            select: { id: true, username: true }
          }
        },
        distinct: ['userId']
      });

      for (const participant of participants) {
        await FCMService.sendTemplatedNotification(
          participant.user.id,
          'lottery_draw_soon',
          {
            roomType,
            timeRemaining
          },
          {
            referenceId: lotteryId
          }
        );
      }

      console.log(`🔔 Lottery draw reminder sent to ${participants.length} participants`);
    } catch (error) {
      console.error('❌ Error sending lottery draw reminder:', error);
    }
  }

  /**
   * Send lottery draw complete notification
   */
  static async notifyLotteryDrawComplete(roomType: string, lotteryId?: string) {
    try {
      // Get all participants
      const participants = await prisma.lotteryEntry.findMany({
        where: {
          instance: {
            room: {
              name: roomType // Using name instead of type based on schema
            }
          }
        },
        include: {
          user: {
            select: { id: true, username: true }
          }
        },
        distinct: ['userId']
      });

      for (const participant of participants) {
        await FCMService.sendTemplatedNotification(
          participant.user.id,
          'lottery_draw_complete',
          {
            roomType
          },
          {
            referenceId: lotteryId
          }
        );
      }

      console.log(`🔔 Lottery draw complete notification sent to ${participants.length} participants`);
    } catch (error) {
      console.error('❌ Error sending lottery draw complete notification:', error);
    }
  }

  /**
   * Send mission completion notification
   */
  static async notifyMissionComplete(userId: string, missionTitle: string, reward: string, missionId?: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true }
      });

      if (!user) return;

      await FCMService.sendTemplatedNotification(
        userId,
        'mission_complete',
        {
          username: user.username,
          missionTitle,
          reward
        },
        {
          referenceId: missionId
        }
      );

      console.log(`🔔 Mission complete notification sent to ${user.username}`);
    } catch (error) {
      console.error('❌ Error sending mission complete notification:', error);
    }
  }

  /**
   * Send mission ladder progress notification
   */
  static async notifyMissionLadderProgress(userId: string, currentStep: number, totalSteps: number, ladderType: string, missionId?: string) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'mission_ladder_progress',
        {
          currentStep,
          totalSteps,
          ladderType
        },
        {
          referenceId: missionId
        }
      );

      console.log(`🔔 Mission ladder progress notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending mission ladder progress notification:', error);
    }
  }

  /**
   * Send daily missions available notification
   */
  static async notifyDailyMissionsAvailable(userId: string, missionCount: number) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'daily_missions_available',
        {
          missionCount
        }
      );

      console.log(`🔔 Daily missions notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending daily missions notification:', error);
    }
  }

  /**
   * Send weekly missions available notification
   */
  static async notifyWeeklyMissionsAvailable(userId: string, missionCount: number) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'weekly_missions_available',
        {
          missionCount
        }
      );

      console.log(`🔔 Weekly missions notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending weekly missions notification:', error);
    }
  }

  /**
   * Send gift card delivered notification
   */
  static async notifyGiftCardDelivered(userId: string, giftCardName: string, redemptionId?: string) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'gift_card_delivered',
        {
          giftCardName
        },
        {
          referenceId: redemptionId
        }
      );

      console.log(`🔔 Gift card delivered notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending gift card delivered notification:', error);
    }
  }

  /**
   * Send gift card redeemed notification
   */
  static async notifyGiftCardRedeemed(userId: string, giftCardName: string, gemsSpent: number, redemptionId?: string) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'gift_card_redeemed',
        {
          giftCardName,
          gemsSpent
        },
        {
          referenceId: redemptionId
        }
      );

      console.log(`🔔 Gift card redeemed notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending gift card redeemed notification:', error);
    }
  }

  /**
   * Send balance update notification
   */
  static async notifyBalanceUpdate(userId: string, newBalance: number) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'balance_update',
        {
          newBalance
        }
      );

      console.log(`🔔 Balance update notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending balance update notification:', error);
    }
  }

  /**
   * Send level up notification
   */
  static async notifyLevelUp(userId: string, newLevel: number, bonus: number) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { username: true }
      });

      if (!user) return;

      await FCMService.sendTemplatedNotification(
        userId,
        'level_up',
        {
          username: user.username,
          newLevel,
          bonus
        }
      );

      console.log(`🔔 Level up notification sent to ${user.username}`);
    } catch (error) {
      console.error('❌ Error sending level up notification:', error);
    }
  }

  /**
   * Send daily bonus notification
   */
  static async notifyDailyBonus(userId: string, bonusAmount: number) {
    try {
      await FCMService.sendTemplatedNotification(
        userId,
        'daily_bonus',
        {
          bonusAmount
        }
      );

      console.log(`🔔 Daily bonus notification sent to user ${userId}`);
    } catch (error) {
      console.error('❌ Error sending daily bonus notification:', error);
    }
  }

  /**
   * Send system announcement to all users
   */
  static async notifySystemAnnouncement(announcementTitle: string, announcementBody: string, targetUserIds?: string[]) {
    try {
      let userIds = targetUserIds;
      
      if (!userIds) {
        // Get all active users if no specific targets
        const users = await prisma.user.findMany({
          select: { id: true },
          where: {
            devices: {
              some: {
                isActive: true
              }
            }
          }
        });
        userIds = users.map(user => user.id);
      }

      for (const userId of userIds) {
        await FCMService.sendTemplatedNotification(
          userId,
          'system_announcement',
          {
            announcementTitle,
            announcementBody
          }
        );
      }

      console.log(`🔔 System announcement sent to ${userIds.length} users`);
    } catch (error) {
      console.error('❌ Error sending system announcement:', error);
    }
  }

  /**
   * Send maintenance notice
   */
  static async notifyMaintenance(maintenanceDate: string, startTime: string, endTime: string) {
    try {
      const users = await prisma.user.findMany({
        select: { id: true },
        where: {
          devices: {
            some: {
              isActive: true
            }
          }
        }
      });

      for (const user of users) {
        await FCMService.sendTemplatedNotification(
          user.id,
          'maintenance_notice',
          {
            maintenanceDate,
            startTime,
            endTime
          }
        );
      }

      console.log(`🔔 Maintenance notice sent to ${users.length} users`);
    } catch (error) {
      console.error('❌ Error sending maintenance notice:', error);
    }
  }

  /**
   * Send inactive user reminder
   */
  static async notifyInactiveUsers(daysSinceLastLogin: number = 7) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysSinceLastLogin);

      const inactiveUsers = await prisma.user.findMany({
        where: {
          lastLoginAt: {
            lt: cutoffDate
          },
          devices: {
            some: {
              isActive: true
            }
          }
        },
        select: { id: true, username: true, lastLoginAt: true }
      });

      for (const user of inactiveUsers) {
        const daysSince = Math.floor(
          (Date.now() - (user.lastLoginAt?.getTime() || 0)) / (1000 * 60 * 60 * 24)
        );

        await FCMService.sendTemplatedNotification(
          user.id,
          'inactive_reminder',
          {
            username: user.username,
            daysSinceLastLogin: daysSince
          }
        );
      }

      console.log(`🔔 Inactive user reminders sent to ${inactiveUsers.length} users`);
    } catch (error) {
      console.error('❌ Error sending inactive user reminders:', error);
    }
  }

  /**
   * Send lottery reminder
   */
  static async notifyLotteryReminder(roomType: string, timeRemaining: string, lotteryId?: string) {
    try {
      // Get users who haven't participated yet but have been active recently
      const activeUsers = await prisma.user.findMany({
        where: {
          lastLoginAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          },
          devices: {
            some: {
              isActive: true
            }
          }
        },
        select: { id: true }
      });

      for (const user of activeUsers) {
        await FCMService.sendTemplatedNotification(
          user.id,
          'lottery_reminder',
          {
            roomType,
            timeRemaining
          },
          {
            referenceId: lotteryId
          }
        );
      }

      console.log(`🔔 Lottery reminder sent to ${activeUsers.length} active users`);
    } catch (error) {
      console.error('❌ Error sending lottery reminder:', error);
    }
  }
}
