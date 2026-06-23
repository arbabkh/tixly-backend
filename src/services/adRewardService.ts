import { prisma } from '../lib/prisma';
import { MissionHooks } from '../utils/missionHooks';
import { BadgeService } from './badgeService';
import {
  AdType,
  AD_LIMITS,
  DEFAULT_ECONOMICS,
  revenuePerImpression,
  ticketsForAdType,
  EconomicsConfig,
} from '../config/economics';

// Number of ads that must be watched to earn one spin token. Spins are the
// highest-yield ticket source, so they are gated behind real ad revenue rather
// than handed out for free. Tunable via env without code changes.
const ADS_PER_SPIN_TOKEN = Number(process.env.ADS_PER_SPIN_TOKEN || 10);

export interface AdWatchResult {
  success: true;
  ticketsGiven: number;
  adType: AdType;
  estimatedRevenueUsd: number;
  adsWatchedToday: number;
  dailyLimit: number;
  spinTokenEarned: boolean;
}

export class AdRewardError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public extra?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AdRewardError';
  }
}

export class AdRewardService {
  static getEstimatedRevenueUsd(ticketCount: number, config: EconomicsConfig = DEFAULT_ECONOMICS): number {
    const perTicket = revenuePerImpression(config.ecpmUsd) / config.ticketsPerStandardAd;
    return Number((ticketCount * perTicket).toFixed(6));
  }

  static async processAdWatch(
    userId: string,
    adType: AdType = 'STANDARD',
    options?: { sponsorshipId?: string; config?: EconomicsConfig }
  ): Promise<AdWatchResult> {
    const config = options?.config ?? DEFAULT_ECONOMICS;
    const limits = AD_LIMITS[adType];
    const ticketsToGrant = ticketsForAdType(adType, config);
    const now = new Date();

    const lastAdView = await prisma.adView.findFirst({
      where: { userId, adType },
      orderBy: { watchedAt: 'desc' },
      select: { watchedAt: true },
    });

    if (lastAdView) {
      const secondsSince = (now.getTime() - lastAdView.watchedAt.getTime()) / 1000;
      if (secondsSince < limits.cooldownSeconds) {
        throw new AdRewardError('Please wait before watching another ad', 429, {
          cooldown: limits.cooldownSeconds,
          timeRemaining: Math.ceil(limits.cooldownSeconds - secondsSince),
          adType,
        });
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const adsWatchedToday = await prisma.adView.count({
      where: { userId, adType, watchedAt: { gte: today } },
    });

    if (adsWatchedToday >= limits.dailyCap) {
      throw new AdRewardError('Daily ad limit reached. Try again tomorrow!', 429, {
        limit: limits.dailyCap,
        watchedToday: adsWatchedToday,
        adType,
      });
    }

    const estimatedRevenueUsd = this.getEstimatedRevenueUsd(ticketsToGrant, config);
    const ticketSource =
      adType === 'STANDARD' ? 'AD_WATCH' : adType === 'PREMIUM' ? 'AD_WATCH_PREMIUM' : 'AD_WATCH_SPONSORED';

    let spinTokenEarned = false;

    await prisma.$transaction(async (tx) => {
      await tx.adView.create({
        data: {
          userId,
          value: estimatedRevenueUsd,
          ticketAwarded: true,
          adType,
          ticketsGranted: ticketsToGrant,
          sponsorshipId: options?.sponsorshipId ?? null,
          watchedAt: now,
        },
      });

      await tx.ticket.createMany({
        data: Array.from({ length: ticketsToGrant }, () => ({
          userId,
          source: ticketSource,
        })),
      });

      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          totalAdsWatched: { increment: 1 },
          totalTicketsEarned: { increment: ticketsToGrant },
        },
        select: { totalAdsWatched: true },
      });

      // Award a spin token every N ads watched (lifetime). Spins are earned, not free.
      if (ADS_PER_SPIN_TOKEN > 0 && updatedUser.totalAdsWatched % ADS_PER_SPIN_TOKEN === 0) {
        await tx.user.update({
          where: { id: userId },
          data: { spinTokens: { increment: 1 } },
        });
        spinTokenEarned = true;
      }
    });

    await MissionHooks.onAdWatched(userId);

    try {
      const { InviteService } = await import('../modules/invites/service');
      await InviteService.tryCompleteReferralQualification(userId);
    } catch {
      // Non-blocking
    }

    try {
      await BadgeService.checkAndUpdateBadgeProgress(userId);
    } catch {
      // Non-blocking
    }

    return {
      success: true,
      ticketsGiven: ticketsToGrant,
      adType,
      estimatedRevenueUsd,
      adsWatchedToday: adsWatchedToday + 1,
      dailyLimit: limits.dailyCap,
      spinTokenEarned,
    };
  }

  static async claimAdMilestone(userId: string, milestoneViews: number) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const mission = await prisma.adMission.findFirst({
      where: { viewsRequired: milestoneViews },
    });
    if (!mission) {
      throw new AdRewardError('Invalid milestone', 400);
    }

    const adViewsToday = await prisma.adView.count({
      where: { userId, watchedAt: { gte: today } },
    });

    if (adViewsToday < mission.viewsRequired) {
      throw new AdRewardError('Milestone not reached yet', 400, {
        currentViews: adViewsToday,
        required: mission.viewsRequired,
      });
    }

    const existing = await prisma.adBonusReward.findFirst({
      where: {
        userId,
        milestone: milestoneViews,
        createdAt: { gte: today },
      },
    });

    if (existing) {
      throw new AdRewardError('Milestone already claimed today', 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.adBonusReward.create({
        data: { userId, milestone: milestoneViews },
      });

      await tx.ticket.createMany({
        data: Array.from({ length: mission.rewardTickets }, () => ({
          userId,
          source: 'AD_MILESTONE',
        })),
      });

      await tx.user.update({
        where: { id: userId },
        data: { totalTicketsEarned: { increment: mission.rewardTickets } },
      });
    });

    return {
      success: true,
      milestone: milestoneViews,
      rewardTickets: mission.rewardTickets,
    };
  }
}
