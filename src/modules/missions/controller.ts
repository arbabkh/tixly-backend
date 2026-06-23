// src/modules/missions/controller.ts
import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { MissionsService } from '../../services/missionsService';

const prisma = new PrismaClient();

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
  };
  body: any;
}

export const getMissions = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user.userId;

  try {
    const missions = await MissionsService.getUserMissions(userId);
    res.json(missions);
  } catch (err) {
    console.error('❌ Failed to fetch missions:', err);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
};

export const claimMission = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user.userId;
  const { missionProgressId } = req.body;

  if (!missionProgressId) {
    return res.status(400).json({ error: 'Missing missionProgressId' });
  }

  try {
    const reward = await MissionsService.claimMissionReward(userId, missionProgressId);
    res.json({ 
      success: true, 
      rewardTickets: reward.rewardTickets,
      rewardGems: reward.rewardGems
    });
  } catch (err) {
    console.error('❌ Error claiming mission:', err);
    const message = err instanceof Error ? err.message : 'Failed to claim mission reward';
    res.status(400).json({ error: message });
  }
};

// New endpoint to manually trigger mission progress (for testing)
export const updateProgress = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user.userId;
  const { action } = req.body;

  if (!action || !['WATCH_ADS', 'INVITE'].includes(action)) {
    return res.status(400).json({ error: 'Invalid action' });
  }

  try {
    await MissionsService.updateMissionProgress(userId, action);
    res.json({ success: true, message: 'Mission progress updated' });
  } catch (err) {
    console.error('❌ Error updating mission progress:', err);
    res.status(500).json({ error: 'Failed to update mission progress' });
  }
};

// Get user's daily stats
export const getDailyStats = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user.userId;

  try {
    const { PrismaClient } = await import('@prisma/client');
    const prisma = new PrismaClient();
    const { startOfDay } = await import('date-fns');
    
    const today = startOfDay(new Date());
    const dailyStats = await prisma.userDailyStats.findFirst({
      where: {
        userId,
        date: today
      }
    });

    res.json(dailyStats || {
      adsWatchedToday: 0,
      roomsJoinedToday: 0,
      bronzeRoomsJoined: 0,
      silverRoomsJoined: 0,
      goldRoomsJoined: 0,
      platinumRoomsJoined: 0
    });
  } catch (err) {
    console.error('❌ Error fetching daily stats:', err);
    res.status(500).json({ error: 'Failed to fetch daily stats' });
  }
};

// Get user's badge progress (for mobile app home screen)
export const getBadgeProgress = async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user.userId;

  try {
    console.log('🔍 Fetching badge progress for user:', userId);

    // Get user's ad watching stats (live count from AdView table)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Count actual ads watched
    const totalAdsWatched = await prisma.adView.count({ 
      where: { userId } 
    });

    console.log('📊 User stats - Ads watched:', totalAdsWatched);

    // Get all ad engagement badges ordered by requirement
    const adBadges = await prisma.badge.findMany({
      where: {
        category: 'AD_ENGAGEMENT'
      },
      orderBy: {
        requirementValue: 'asc'
      }
    });

    console.log('📊 Found', adBadges.length, 'ad engagement badges');
    console.log('📊 Ad badges:', adBadges.map(b => `${b.name} (${b.requirementValue} ads)`).join(', '));

    // Get user's unlocked badges
    const unlockedBadges = await prisma.userBadge.findMany({
      where: {
        userId,
        isUnlocked: true,
        badge: {
          category: 'AD_ENGAGEMENT'
        }
      },
      select: {
        badgeId: true,
        badge: {
          select: {
            name: true
          }
        }
      }
    });

    console.log('📊 User has unlocked', unlockedBadges.length, 'badges:', unlockedBadges.map(ub => ub.badge.name).join(', '));

    const unlockedBadgeIds = new Set(unlockedBadges.map(ub => ub.badgeId));
    console.log('📊 Unlocked badge IDs:', Array.from(unlockedBadgeIds));
    console.log('📊 All badge IDs:', adBadges.map(b => b.id));

    // Find the next badge to unlock
    const nextBadge = adBadges.find(badge => {
      const isUnlocked = unlockedBadgeIds.has(badge.id);
      console.log(`📊 Checking badge ${badge.name}: unlocked=${isUnlocked}`);
      return !isUnlocked;
    });
    
    console.log('📊 Next badge to unlock:', nextBadge ? nextBadge.name : 'None');

    const response: any = {
      adWatchingProgress: null,
      ticketProgress: null
    };

    // Format ad watching badge progress
    if (nextBadge) {
      const adsRemaining = Math.max(0, nextBadge.requirementValue - totalAdsWatched);
      const progressPercentage = Math.round((totalAdsWatched / nextBadge.requirementValue) * 100);
      const isUnlocked = adsRemaining === 0;

      console.log(`📊 Next badge: ${nextBadge.name} - ${totalAdsWatched}/${nextBadge.requirementValue} ads`);

      response.adWatchingProgress = {
        badgeId: nextBadge.id,
        badgeName: nextBadge.name,
        badgeDescription: nextBadge.description,
        badgeTier: nextBadge.tier,
        progress: totalAdsWatched,
        target: nextBadge.requirementValue,
        remaining: adsRemaining,
        progressPercentage,
        rewardTickets: nextBadge.ticketReward,
        iconUrl: nextBadge.iconUrl,
        isUnlocked,
        message: isUnlocked
          ? `🎉 You've unlocked the ${nextBadge.name} Badge! Claim your ${nextBadge.ticketReward} tickets!`
          : `You're only ${adsRemaining} ${adsRemaining === 1 ? 'ad' : 'ads'} away from unlocking the ${nextBadge.name} Badge! 🎯`
      };
    } else if (unlockedBadgeIds.size === adBadges.length && adBadges.length > 0) {
      // All ad badges unlocked
      console.log('🎉 All ad engagement badges unlocked!');
      response.adWatchingProgress = {
        message: '🏆 Congratulations! You\'ve unlocked all ad engagement badges!',
        allUnlocked: true
      };
    } else {
      // No badges found (shouldn't happen)
      console.log('⚠️ No ad engagement badges found in database');
    }

    res.json(response);
  } catch (err) {
    console.error('❌ Error fetching badge progress:', err);
    res.status(500).json({ error: 'Failed to fetch badge progress' });
  }
};