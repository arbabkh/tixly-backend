import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { differenceInMinutes, formatDistanceToNow } from 'date-fns';

const prisma = new PrismaClient();
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'secret';

/**
 * Spin economy: spins are earned by watching ads, never handed out freely.
 *
 * Two ways to obtain a spin:
 *   1. One free daily spin. By default this is available without conditions (so
 *      older app builds that don't prompt for an ad keep working). Set
 *      FREE_SPIN_REQUIRES_AD=true to require watching an ad that day — turn this
 *      on once the mobile app shows a "watch an ad to spin" flow.
 *   2. Spin tokens — earned at 1 per ADS_PER_SPIN_TOKEN ads (see adRewardService),
 *      stored on User.spinTokens, and spendable on any later day.
 *
 * A spin draws from the free daily spin first, then from earned tokens. A single
 * daily ceiling (MAX_TOTAL_SPINS_PER_DAY) spans BOTH spin systems (legacy
 * /spin-wheel + slot /spin-result) so users can't double-dip or dump a large
 * token stash in one session.
 */
const FREE_DAILY_SPIN_ENABLED = process.env.FREE_DAILY_SPIN_ENABLED !== 'false';
// Off by default for backward compatibility with app builds that don't gate the
// spin behind an ad. Flip on when the mobile app handles WATCH_AD_REQUIRED.
const FREE_SPIN_REQUIRES_AD = process.env.FREE_SPIN_REQUIRES_AD === 'true';
const MAX_TOTAL_SPINS_PER_DAY = Number(process.env.MAX_TOTAL_SPINS_PER_DAY || 10);
// Hard ceiling on tickets granted by a single legacy-wheel spin, regardless of
// what the DB-seeded SpinReward says. Protects against stale high-value seeds.
const MAX_LEGACY_SPIN_TICKETS = Number(process.env.MAX_LEGACY_SPIN_TICKETS || 25);

// Utility function for time formatting
function getTimeAgo(date: Date): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

// Helper: Get today's date in YYYY-MM-DD format
function getTodayDate(): string {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

// Helper: start of the current UTC day
function getStartOfTodayUtc(): Date {
  return new Date(getTodayDate());
}

/** Has the user watched at least one ad today? (Unlocks the free daily spin.) */
async function hasWatchedAdToday(userId: string): Promise<boolean> {
  const count = await prisma.adView.count({
    where: { userId, watchedAt: { gte: getStartOfTodayUtc() } },
  });
  return count > 0;
}

/** Total spins consumed today across BOTH spin systems (legacy + slot). */
async function getTotalSpinsToday(userId: string): Promise<number> {
  const start = getStartOfTodayUtc();
  const [legacy, slot] = await Promise.all([
    prisma.spinHistory.count({ where: { userId, createdAt: { gte: start } } }),
    prisma.spinResult.count({ where: { userId, createdAt: { gte: start } } }),
  ]);
  return legacy + slot;
}

interface SpinAvailability {
  freeSpinAllowance: number; // 0 or 1 (1 if free spin enabled and ad watched today)
  spinTokens: number;        // earned, persistent tokens
  spinsUsedToday: number;    // across both systems
  spinsRemaining: number;    // capped by MAX_TOTAL_SPINS_PER_DAY
  watchedAdToday: boolean;
}

/** Single source of truth for how many spins a user may take right now. */
async function getSpinAvailability(userId: string): Promise<SpinAvailability> {
  const [watchedAdToday, spinsUsedToday, user] = await Promise.all([
    hasWatchedAdToday(userId),
    getTotalSpinsToday(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { spinTokens: true } }),
  ]);

  const spinTokens = user?.spinTokens ?? 0;
  const freeSpinUnlocked = FREE_DAILY_SPIN_ENABLED && (!FREE_SPIN_REQUIRES_AD || watchedAdToday);
  const freeSpinAllowance = freeSpinUnlocked ? 1 : 0;
  const pool = Math.min(freeSpinAllowance + spinTokens, MAX_TOTAL_SPINS_PER_DAY);
  const spinsRemaining = Math.max(0, pool - spinsUsedToday);

  return { freeSpinAllowance, spinTokens, spinsUsedToday, spinsRemaining, watchedAdToday };
}

/**
 * Settle a spin against the user's allowance: the free daily spin is consumed
 * first, otherwise one token is spent. `spinsUsedToday` is the count BEFORE this
 * spin was recorded. Returns whether a token was spent.
 */
async function consumeSpinAllowance(userId: string, availability: SpinAvailability): Promise<boolean> {
  const usedFreeSpin = availability.spinsUsedToday < availability.freeSpinAllowance;
  if (!usedFreeSpin) {
    await prisma.user.update({
      where: { id: userId },
      data: { spinTokens: { decrement: 1 } },
    });
    return true;
  }
  return false;
}

/** Standard rejection when no spins are available, with a helpful reason. */
function noSpinsResponse(res: any, availability: SpinAvailability) {
  // Only surface the ad-gate error when an ad is actually what's blocking the
  // free spin. With FREE_SPIN_REQUIRES_AD off this never fires, so older app
  // builds only ever see the familiar 400.
  if (
    FREE_DAILY_SPIN_ENABLED &&
    FREE_SPIN_REQUIRES_AD &&
    !availability.watchedAdToday &&
    availability.spinTokens === 0
  ) {
    return res.status(403).json({
      success: false,
      error: 'WATCH_AD_REQUIRED',
      message: 'Watch an ad to unlock your daily spin, or earn spin tokens by watching ads.',
      spinsRemaining: 0,
    });
  }
  return res.status(400).json({
    success: false,
    error: 'NO_SPINS_REMAINING',
    message: 'No spins remaining. Watch more ads to earn spin tokens.',
    spinsRemaining: 0,
  });
}

// Helper: Determine reward based on combination
//
// Payouts are intentionally low relative to ad value (1 ad = 1 ticket).
// A $10 gift card costs 1000 tickets, so the wheel must not become a faster
// path to tickets than watching ads. Expected value here is ~5.7 tickets/spin.
// Spins are NOT awarded by the wheel — they are earned only by watching ads —
// so there is no self-chaining reward.
function getRewardForCombination(col1: string, col2: string, col3: string) {
  // Check for triples first (highest rewards)
  if (col1 === col2 && col2 === col3) {
    if (col1 === 'gem') {
      return { type: 'TICKET', amount: 25, label: '💎💎💎 JACKPOT! +25 Tickets', isJackpot: true };
    }
    if (col1 === 'ticket') {
      return { type: 'TICKET', amount: 15, label: '🎫🎫🎫 +15 Tickets', isJackpot: false };
    }
    if (col1 === 'play-icon') {
      return { type: 'TICKET', amount: 5, label: '🎬🎬🎬 +5 Tickets', isJackpot: false };
    }
  }

  // Check for pairs
  const cols = [col1, col2, col3];
  const gemCount = cols.filter(c => c === 'gem').length;
  const playIconCount = cols.filter(c => c === 'play-icon').length;
  const ticketCount = cols.filter(c => c === 'ticket').length;

  if (gemCount === 2) {
    return { type: 'TICKET', amount: 8, label: '💎💎 +8 Tickets', isJackpot: false };
  }

  if (ticketCount === 2) {
    return { type: 'TICKET', amount: 5, label: '🎫🎫 +5 Tickets', isJackpot: false };
  }

  if (playIconCount === 2) {
    return { type: 'TICKET', amount: 2, label: '🎬🎬 +2 Tickets', isJackpot: false };
  }

  // All three different (gem + ticket + play-icon)
  if (gemCount === 1 && ticketCount === 1 && playIconCount === 1) {
    return { type: 'TICKET', amount: 3, label: '💎🎫🎬 +3 Tickets', isJackpot: false };
  }

  // Default consolation
  return { type: 'TICKET', amount: 1, label: '🎲 +1 Ticket', isJackpot: false };
}


export const spinWheel = async (req, res) => {
    const userId = req.user.userId;

    // Spins are earned by watching ads: free daily spin (needs an ad today) + tokens.
    const availability = await getSpinAvailability(userId);
    if (availability.spinsRemaining <= 0) {
      return noSpinsResponse(res, availability);
    }

    const rewards = await prisma.spinReward.findMany();
    const selected = weightedRandom(rewards);

    await prisma.spinHistory.create({
      data: {
        userId,
        rewardId: selected.id,
      },
    });

    // Consume the free spin (or a token) for this spin.
    await consumeSpinAllowance(userId, availability);

    // Grant reward based on type
    if (selected.rewardType === 'TICKET') {
      const ticketsToGrant = Math.min(selected.amount, MAX_LEGACY_SPIN_TICKETS);
      await prisma.ticket.createMany({
        data: Array(ticketsToGrant).fill({ userId, source: 'SPIN_WHEEL' }),
      });
    } else if (selected.rewardType === 'XP') {
      await prisma.user.update({
        where: { id: userId },
        data: {
          xp: { increment: selected.amount },
        },
      });
    } else if (selected.rewardType === 'GEMS') {
      // This is a jackpot! Award gems and record it
      await prisma.user.update({
        where: { id: userId },
        data: {
          balance: { increment: selected.amount },
        },
      });

      // Record the jackpot (will work after server restart)
      try {
        await (prisma as any).jackpot.create({
          data: {
            userId,
            type: 'daily_spin',
            gemAmount: selected.amount,
            triggerType: 'spin_wheel',
            metadata: {
              rewardLabel: selected.label,
              spinDate: new Date().toISOString(),
            },
          },
        });
      } catch (error) {
        console.log('Jackpot recording will be available after server restart');
      }

      console.log(`🎊 JACKPOT! User ${userId} won ${selected.amount} gems from daily spin!`);
    }
  
    res.json({
      success: true,
      reward: selected,
      isJackpot: selected.rewardType === 'GEMS'
    });
  };

const SPIN_SYMBOLS = ['gem', 'play-icon', 'ticket'] as const;

/** Server-side RNG — client cannot choose jackpot combinations */
function rollSpinColumns(): [string, string, string] {
  const pick = () => SPIN_SYMBOLS[Math.floor(Math.random() * SPIN_SYMBOLS.length)];
  return [pick(), pick(), pick()];
}

// Spin: server rolls outcome, then awards (client may animate to returned columns)
export const spinResult = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Spins are earned by watching ads: free daily spin (needs an ad today) + tokens.
    const availability = await getSpinAvailability(userId);
    if (availability.spinsRemaining <= 0) {
      return noSpinsResponse(res, availability);
    }

    const [column1, column2, column3] = rollSpinColumns();

    // Determine reward based on combination
    const reward = getRewardForCombination(column1, column2, column3);

    // Create spin result record
    const spinResult = await prisma.spinResult.create({
      data: {
        userId,
        column1,
        column2,
        column3,
        rewardType: reward.type,
        rewardAmount: reward.amount,
        isJackpot: reward.isJackpot,
      },
    });

    // Consume the free spin (or a token) for this spin.
    await consumeSpinAllowance(userId, availability);

    // Award reward (all wheel rewards are tickets — spins come only from ads).
    if (reward.type === 'TICKET') {
      await prisma.ticket.createMany({
        data: Array(reward.amount).fill({ userId, source: 'SPIN_WHEEL' }),
      });

      if (reward.isJackpot) {
        console.log(`🎊 JACKPOT! User ${userId} won ${reward.amount} tickets from spin wheel!`);
      }
    }

    // Recompute remaining spins after this spin.
    const updatedAvailability = await getSpinAvailability(userId);

    const ticketCount = await prisma.ticket.count({
      where: { userId, usedForRedemption: false },
    });

    res.json({
      success: true,
      combination: { column1, column2, column3 },
      reward: {
        type: reward.type,
        amount: reward.amount,
        label: reward.label,
      },
      userBalance: {
        tickets: ticketCount,
        spinTokens: updatedAvailability.spinTokens,
        spinsRemaining: updatedAvailability.spinsRemaining,
      },
      isJackpot: reward.isJackpot,
      spinResultId: spinResult.id,
    });

  } catch (error: any) {
    console.error('❌ Error processing spin result:', error);
    res.status(500).json({ success: false, error: 'Failed to process spin result' });
  }
};

// NEW: Get Spin Status (how many spins available)
export const getSpinStatus = async (req, res) => {
  try {
    const userId = req.user.userId;
    const todayDate = getTodayDate();

    const availability = await getSpinAvailability(userId);

    // Calculate reset time (next midnight UTC)
    const tomorrow = new Date(todayDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const resetTime = tomorrow.toISOString();

    const freeSpinAvailable =
      availability.freeSpinAllowance > 0 && availability.spinsUsedToday < availability.freeSpinAllowance;

    res.json({
      success: true,
      spinsRemaining: availability.spinsRemaining,
      spinTokens: availability.spinTokens,
      freeSpinAvailable,
      watchedAdToday: availability.watchedAdToday,
      freeDailySpinEnabled: FREE_DAILY_SPIN_ENABLED,
      totalSpinsUsedToday: availability.spinsUsedToday,
      // Backward-compat aliases for older app builds that read these fields.
      freeSpinUsed: !freeSpinAvailable,
      extraSpins: availability.spinTokens,
      resetTime,
    });

  } catch (error: any) {
    console.error('❌ Error fetching spin status:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch spin status' });
  }
};

// NEW: Get Spin History
export const getSpinHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const spinResults = await prisma.spinResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    });

    const totalSpins = await prisma.spinResult.count({
      where: { userId },
    });

    const totalTicketsWon = await prisma.spinResult.aggregate({
      where: { userId, rewardType: 'TICKET' },
      _sum: { rewardAmount: true },
    });

    // Historical only — the wheel no longer awards extra spins. Spins are earned
    // by watching ads (see User.spinTokens / adRewardService).
    const totalExtraSpinsWon = await prisma.spinResult.aggregate({
      where: { userId, rewardType: 'EXTRA_SPIN' },
      _sum: { rewardAmount: true },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { spinTokens: true },
    });

    res.json({
      success: true,
      spinResults: spinResults.map(spin => ({
        id: spin.id,
        combination: `${spin.column1}-${spin.column2}-${spin.column3}`,
        reward: `${spin.rewardType}: ${spin.rewardAmount}`,
        isJackpot: spin.isJackpot,
        createdAt: spin.createdAt,
      })),
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalSpins,
        pages: Math.ceil(totalSpins / Number(limit)),
      },
      stats: {
        totalSpins,
        totalTicketsWon: totalTicketsWon._sum.rewardAmount || 0,
        totalExtraSpinsWon: totalExtraSpinsWon._sum.rewardAmount || 0, // historical
        spinTokens: user?.spinTokens ?? 0,
      },
    });

  } catch (error: any) {
    console.error('❌ Error fetching spin history:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch spin history' });
  }
};

/** Admin-only: award gems to a user (moved from public games routes) */
export const adminTriggerJackpot = async (req, res) => {
  try {
    const { userId, gemAmount, type = 'admin_manual' } = req.body;

    if (!userId || !gemAmount || gemAmount < 1) {
      return res.status(400).json({ error: 'userId and valid gemAmount are required' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { balance: { increment: gemAmount } },
    });

    const jackpot = await (prisma as any).jackpot.create({
      data: {
        userId,
        type,
        gemAmount,
        triggerType: 'admin_trigger',
        metadata: {
          triggeredBy: 'admin',
          timestamp: new Date().toISOString(),
        },
      },
    });

    res.json({
      success: true,
      message: `Awarded ${gemAmount} gems to user`,
      newBalance: updatedUser.balance,
      jackpotId: jackpot.id,
    });
  } catch (error) {
    console.error('Error triggering admin jackpot:', error);
    res.status(500).json({ error: 'Failed to trigger jackpot' });
  }
};

// Get user's jackpot history
export const getJackpotHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const jackpots = await (prisma as any).jackpot.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: Number(limit),
    });

    const totalJackpots = await (prisma as any).jackpot.count({
      where: { userId },
    });

    const totalGemsWon = await (prisma as any).jackpot.aggregate({
      where: { userId },
      _sum: { gemAmount: true },
    });

    res.json({
      success: true,
      jackpots,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: totalJackpots,
        pages: Math.ceil(totalJackpots / Number(limit)),
      },
      stats: {
        totalJackpots,
        totalGemsWon: totalGemsWon._sum.gemAmount || 0,
      },
    });

  } catch (error) {
    console.error('❌ Error fetching jackpot history:', error);
    res.status(500).json({ error: 'Failed to fetch jackpot history' });
  }
};

// Get recent jackpot winners (for leaderboard/feed)
export const getRecentJackpots = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const recentJackpots = await (prisma as any).jackpot.findMany({
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
      include: {
        user: {
          select: {
            username: true,
            avatarUrl: true,
          },
        },
      },
    });

    res.json({
      success: true,
      recentJackpots: recentJackpots.map(jackpot => ({
        id: jackpot.id,
        username: jackpot.user.username,
        avatarUrl: jackpot.user.avatarUrl,
        type: jackpot.type,
        gemAmount: jackpot.gemAmount,
        triggerType: jackpot.triggerType,
        createdAt: jackpot.createdAt,
        timeAgo: getTimeAgo(jackpot.createdAt),
      })),
    });

  } catch (error) {
    console.error('❌ Error fetching recent jackpots:', error);
    res.status(500).json({ error: 'Failed to fetch recent jackpots' });
  }
};
  
  // Utility function
  function weightedRandom(rewards) {
    const totalWeight = rewards.reduce((sum, r) => sum + r.weight, 0);
    const rand = Math.random() * totalWeight;
    let sum = 0;
    for (const reward of rewards) {
      sum += reward.weight;
      if (rand <= sum) return reward;
    }
  }