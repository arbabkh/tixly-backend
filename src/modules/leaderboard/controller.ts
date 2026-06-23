import { PrismaClient } from '@prisma/client';
import { Request, Response } from 'express';
import { startOfWeek, endOfWeek, startOfDay } from 'date-fns';

const prisma = new PrismaClient();

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
  };
  body: any;
  query: any;
}

interface LeaderboardEntry {
  userId: string;
  username: string;
  avatarUrl?: string;
  level: number;
  adViews: number;
  ticketsSpent: number;
  gemsEarned: number;
  totalScore: number;
  rank: number;
}

// Calculate user level from XP
function calculateLevelAndProgress(xp: number) {
  let level = 1;
  let totalXPForPrev = 0;

  function requiredXP(level: number) {
    return 10 * level * level;
  }

  while (xp >= totalXPForPrev + requiredXP(level)) {
    totalXPForPrev += requiredXP(level);
    level++;
  }

  const xpIntoLevel = xp - totalXPForPrev;
  const xpForCurrentLevel = requiredXP(level);
  const progress = xpIntoLevel / xpForCurrentLevel;

  return { level, progress };
}

// Calculate total score based on activities
function calculateTotalScore(adViews: number, ticketsSpent: number, gemsEarned: number): number {
  // Scoring system: 1 point per ad view, 2 points per ticket spent, 0.1 points per gem earned
  return adViews * 1 + ticketsSpent * 2 + gemsEarned * 0.1;
}

export const getLeaderboard = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { period = 'all-time', limit = 50 } = req.query;
    const currentUserId = req.user.userId;

    // Determine date range based on period
    let dateFilter: any = {};
    if (period === 'weekly') {
      const now = new Date();
      const weekStart = startOfWeek(now, { weekStartsOn: 1 }); // Monday start
      const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
      
      dateFilter = {
        gte: weekStart,
        lte: weekEnd
      };
    } else if (period === 'daily') {
      const today = startOfDay(new Date());
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      dateFilter = {
        gte: today,
        lt: tomorrow
      };
    }
    // For 'all-time', no date filter is applied

    console.log(`📊 Generating ${period} leaderboard...`);

    // Get all users with their basic info
    const users = await prisma.user.findMany({
      where: {
        isBanned: false
      },
      select: {
        id: true,
        username: true,
        avatarUrl: true,
        xp: true
      }
    });

    // Build leaderboard entries
    const leaderboardEntries: LeaderboardEntry[] = [];

    for (const user of users) {
      // Get ad views count
      const adViewsCount = await prisma.adView.count({
        where: {
          userId: user.id,
          ...(Object.keys(dateFilter).length > 0 && { watchedAt: dateFilter })
        }
      });

      // Get tickets spent count
      const ticketsSpentCount = await prisma.ticket.count({
        where: {
          userId: user.id,
          usedForRedemption: true,
          ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
        }
      });

      // Get gems earned from lottery wins
      const gemsEarnedResult = await prisma.lotteryWinner.aggregate({
        where: {
          userId: user.id,
          ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
        },
        _sum: {
          prize: true
        }
      });

      const gemsEarned = gemsEarnedResult._sum.prize || 0;
      const { level } = calculateLevelAndProgress(user.xp);
      const totalScore = calculateTotalScore(adViewsCount, ticketsSpentCount, gemsEarned);

      leaderboardEntries.push({
        userId: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        level,
        adViews: adViewsCount,
        ticketsSpent: ticketsSpentCount,
        gemsEarned,
        totalScore,
        rank: 0 // Will be set after sorting
      });
    }

    // Sort by total score (descending) and assign ranks
    leaderboardEntries.sort((a, b) => b.totalScore - a.totalScore);
    leaderboardEntries.forEach((entry, index) => {
      entry.rank = index + 1;
    });

    // Limit results
    const limitedEntries = leaderboardEntries.slice(0, Number(limit));

    // Find current user's position in full leaderboard
    const currentUserEntry = leaderboardEntries.find(entry => entry.userId === currentUserId);
    const currentUserRank = currentUserEntry ? currentUserEntry.rank : null;

    // If current user is not in top results, include their entry separately
    let currentUserInResults = limitedEntries.some(entry => entry.userId === currentUserId);

    const response = {
      period,
      totalUsers: leaderboardEntries.length,
      leaderboard: limitedEntries.map(entry => ({
        rank: entry.rank,
        username: entry.username,
        avatarUrl: entry.avatarUrl,
        level: entry.level,
        stats: {
          adViews: entry.adViews,
          ticketsSpent: entry.ticketsSpent,
          gemsEarned: entry.gemsEarned,
          totalScore: Math.round(entry.totalScore * 10) / 10 // Round to 1 decimal
        }
      })),
      currentUser: currentUserEntry ? {
        rank: currentUserRank,
        username: currentUserEntry.username,
        avatarUrl: currentUserEntry.avatarUrl,
        level: currentUserEntry.level,
        stats: {
          adViews: currentUserEntry.adViews,
          ticketsSpent: currentUserEntry.ticketsSpent,
          gemsEarned: currentUserEntry.gemsEarned,
          totalScore: Math.round(currentUserEntry.totalScore * 10) / 10
        },
        inTopResults: currentUserInResults
      } : null
    };

    res.json(response);
  } catch (error) {
    console.error('❌ Error generating leaderboard:', error);
    res.status(500).json({ error: 'Failed to generate leaderboard' });
  }
};

export const getLeaderboardStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentUserId = req.user.userId;

    // Get overall platform stats
    const [totalUsers, totalAdViews, totalTicketsSpent, totalGemsEarned] = await Promise.all([
      prisma.user.count({ where: { isBanned: false } }),
      prisma.adView.count(),
      prisma.ticket.count({ where: { usedForRedemption: true } }),
      prisma.lotteryWinner.aggregate({ _sum: { prize: true } })
    ]);

    // Get current user's all-time stats
    const [userAdViews, userTicketsSpent, userGemsEarned] = await Promise.all([
      prisma.adView.count({ where: { userId: currentUserId } }),
      prisma.ticket.count({ 
        where: { 
          userId: currentUserId, 
          usedForRedemption: true 
        } 
      }),
      prisma.lotteryWinner.aggregate({ 
        where: { userId: currentUserId },
        _sum: { prize: true } 
      })
    ]);

    const userTotalGemsEarned = userGemsEarned._sum.prize || 0;
    const userTotalScore = calculateTotalScore(userAdViews, userTicketsSpent, userTotalGemsEarned);

    res.json({
      platform: {
        totalUsers,
        totalAdViews,
        totalTicketsSpent,
        totalGemsEarned: totalGemsEarned._sum.prize || 0
      },
      currentUser: {
        adViews: userAdViews,
        ticketsSpent: userTicketsSpent,
        gemsEarned: userTotalGemsEarned,
        totalScore: Math.round(userTotalScore * 10) / 10
      }
    });
  } catch (error) {
    console.error('❌ Error getting leaderboard stats:', error);
    res.status(500).json({ error: 'Failed to get leaderboard stats' });
  }
};

export const getTopPerformers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { category = 'total', period = 'all-time' } = req.query;

    // Determine date range
    let dateFilter: any = {};
    if (period === 'weekly') {
      const now = new Date();
      const weekStart = startOfWeek(now, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
      dateFilter = { gte: weekStart, lte: weekEnd };
    }

    let topPerformers: any[] = [];

    if (category === 'ads') {
      // Top ad watchers
      const adStats = await prisma.adView.groupBy({
        by: ['userId'],
        where: Object.keys(dateFilter).length > 0 ? { watchedAt: dateFilter } : {},
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10
      });

      const userIds = adStats.map(stat => stat.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, username: true, avatarUrl: true, xp: true }
      });

      topPerformers = adStats.map(stat => {
        const user = users.find(u => u.id === stat.userId);
        return {
          username: user?.username,
          avatarUrl: user?.avatarUrl,
          level: calculateLevelAndProgress(user?.xp || 0).level,
          value: stat._count.id,
          category: 'Ad Views'
        };
      });

    } else if (category === 'tickets') {
      // Top ticket spenders
      const ticketStats = await prisma.ticket.groupBy({
        by: ['userId'],
        where: {
          usedForRedemption: true,
          ...(Object.keys(dateFilter).length > 0 && { createdAt: dateFilter })
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10
      });

      const userIds = ticketStats.map(stat => stat.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, username: true, avatarUrl: true, xp: true }
      });

      topPerformers = ticketStats.map(stat => {
        const user = users.find(u => u.id === stat.userId);
        return {
          username: user?.username,
          avatarUrl: user?.avatarUrl,
          level: calculateLevelAndProgress(user?.xp || 0).level,
          value: stat._count.id,
          category: 'Tickets Spent'
        };
      });

    } else if (category === 'gems') {
      // Top gem earners
      const gemStats = await prisma.lotteryWinner.groupBy({
        by: ['userId'],
        where: Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {},
        _sum: { prize: true },
        orderBy: { _sum: { prize: 'desc' } },
        take: 10
      });

      const userIds = gemStats.map(stat => stat.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, username: true, avatarUrl: true, xp: true }
      });

      topPerformers = gemStats.map(stat => {
        const user = users.find(u => u.id === stat.userId);
        return {
          username: user?.username,
          avatarUrl: user?.avatarUrl,
          level: calculateLevelAndProgress(user?.xp || 0).level,
          value: stat._sum.prize || 0,
          category: 'Gems Earned'
        };
      });
    }

    res.json({
      category,
      period,
      topPerformers: topPerformers.map((performer, index) => ({
        rank: index + 1,
        ...performer
      }))
    });

  } catch (error) {
    console.error('❌ Error getting top performers:', error);
    res.status(500).json({ error: 'Failed to get top performers' });
  }
};
