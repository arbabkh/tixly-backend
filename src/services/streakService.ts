import { differenceInDays, startOfDay } from 'date-fns';
import { prisma } from '../lib/prisma';
import { BadgeService } from './badgeService';
import { MissionsService } from './missionsService';

const MAX_DAILY_STREAK_TICKETS = 5;

export class StreakService {
  /**
   * Update streak counters on login (no ticket grant).
   */
  static async updateStreakOnLogin(userId: string): Promise<{
    currentStreak: number;
    longestStreak: number;
    streakBroken: boolean;
  }> {
    const result = await this.applyStreakDayRoll(userId, { grantTickets: false });
    await BadgeService.checkAndUpdateBadgeProgress(userId);

    const loginHour = new Date().getHours();
    await BadgeService.checkTimeBasedBadges(userId, loginHour);

    return {
      currentStreak: result.currentStreak,
      longestStreak: result.longestStreak,
      streakBroken: result.streakBroken,
    };
  }

  /**
   * Daily reward: once per calendar day, 1–5 tickets by streak length.
   */
  static async claimDailyReward(userId: string): Promise<{
    ticketsGiven: number;
    currentStreak: number;
    longestStreak: number;
    streakBroken: boolean;
    alreadyClaimed: boolean;
    message: string;
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { lastDailyRewardAt: true },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const todayStart = startOfDay(new Date());
    if (user.lastDailyRewardAt && startOfDay(user.lastDailyRewardAt).getTime() === todayStart.getTime()) {
      const info = await prisma.user.findUnique({
        where: { id: userId },
        select: { currentStreak: true, longestStreak: true },
      });
      return {
        ticketsGiven: 0,
        currentStreak: info?.currentStreak ?? 0,
        longestStreak: info?.longestStreak ?? 0,
        streakBroken: false,
        alreadyClaimed: true,
        message: 'Already claimed today',
      };
    }

    const result = await this.applyStreakDayRoll(userId, { grantTickets: true });
    await MissionsService.updateStreakMissionProgress(userId);
    await BadgeService.checkAndUpdateBadgeProgress(userId);

    return {
      ticketsGiven: result.ticketsGiven,
      currentStreak: result.currentStreak,
      longestStreak: result.longestStreak,
      streakBroken: result.streakBroken,
      alreadyClaimed: false,
      message: `You received ${result.ticketsGiven} ticket(s) for your ${result.currentStreak}-day streak!`,
    };
  }

  static async getStreakInfo(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        currentStreak: true,
        longestStreak: true,
        lastStreakCheckAt: true,
        lastDailyRewardAt: true,
        streakCount: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      currentStreak: user.currentStreak,
      longestStreak: user.longestStreak,
      lastStreakCheckAt: user.lastStreakCheckAt,
      lastDailyRewardAt: user.lastDailyRewardAt,
      /** @deprecated use currentStreak */
      streakCount: user.currentStreak,
    };
  }

  private static async applyStreakDayRoll(
    userId: string,
    options: { grantTickets: boolean }
  ): Promise<{
    currentStreak: number;
    longestStreak: number;
    streakBroken: boolean;
    ticketsGiven: number;
  }> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        currentStreak: true,
        longestStreak: true,
        lastStreakCheckAt: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const now = new Date();
    const todayStart = startOfDay(now);
    let currentStreak = user.currentStreak;
    let longestStreak = user.longestStreak;
    let streakBroken = false;
    let ticketsGiven = 0;

    if (!user.lastStreakCheckAt) {
      currentStreak = 1;
      longestStreak = Math.max(longestStreak, 1);
    } else {
      const lastDay = startOfDay(user.lastStreakCheckAt);
      const daysDiff = differenceInDays(todayStart, lastDay);

      if (daysDiff === 0) {
        // Same day — keep streak
      } else if (daysDiff === 1) {
        currentStreak += 1;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 1;
        streakBroken = user.currentStreak > 1;
      }
    }

    const rewardTickets = Math.min(currentStreak, MAX_DAILY_STREAK_TICKETS);

    await prisma.$transaction(async (tx) => {
      if (options.grantTickets && rewardTickets > 0) {
        await tx.ticket.createMany({
          data: Array.from({ length: rewardTickets }, () => ({
            userId,
            source: 'DAILY_STREAK',
          })),
        });
        ticketsGiven = rewardTickets;
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          currentStreak,
          longestStreak,
          streakCount: currentStreak,
          lastStreakCheckAt: now,
          lastLoginAt: now,
          ...(options.grantTickets ? { lastDailyRewardAt: now } : {}),
          ...(options.grantTickets
            ? { totalTicketsEarned: { increment: ticketsGiven } }
            : {}),
        },
      });
    });

    return { currentStreak, longestStreak, streakBroken, ticketsGiven };
  }
}
