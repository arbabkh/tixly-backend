import { Request, Response } from 'express';
import { BadgeService } from '../../services/badgeService';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
  };
  userId?: string;
}

export class BadgeController {
  /**
   * GET /api/badges/gallery
   * Get badge gallery with user progress (grouped by category)
   */
  static async getBadgeGallery(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const gallery = await BadgeService.getBadgeGallery(userId);

      res.status(200).json({
        success: true,
        data: gallery,
      });
    } catch (error) {
      console.error('Error getting badge gallery:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get badge gallery',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/badges/user
   * Get all user badges with progress
   */
  static async getUserBadges(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const badges = await BadgeService.getUserBadgesWithProgress(userId);

      // Calculate statistics
      const stats = {
        total: badges.length,
        unlocked: badges.filter((b) => b.isUnlocked).length,
        locked: badges.filter((b) => !b.isUnlocked).length,
        claimed: badges.filter((b) => b.rewardClaimed).length,
        unclaimed: badges.filter((b) => b.isUnlocked && !b.rewardClaimed).length,
        totalTicketsEarned: badges
          .filter((b) => b.rewardClaimed)
          .reduce((sum, b) => sum + b.ticketReward, 0),
        totalTicketsPending: badges
          .filter((b) => b.isUnlocked && !b.rewardClaimed)
          .reduce((sum, b) => sum + b.ticketReward, 0),
      };

      res.status(200).json({
        success: true,
        data: {
          badges,
          stats,
        },
      });
    } catch (error) {
      console.error('Error getting user badges:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user badges',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * POST /api/badges/:badgeId/claim
   * Claim badge reward
   */
  static async claimBadgeReward(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;
      const { badgeId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!badgeId) {
        return res.status(400).json({
          success: false,
          message: 'Badge ID is required',
        });
      }

      const result = await BadgeService.claimBadgeReward(userId, badgeId);

      res.status(200).json({
        success: true,
        message: `Claimed ${result.ticketsAwarded} tickets from ${result.badge.name}!`,
        data: result,
      });
    } catch (error) {
      console.error('Error claiming badge reward:', error);
      
      // Handle specific errors
      if (error instanceof Error) {
        if (error.message.includes('not found')) {
          return res.status(404).json({
            success: false,
            message: 'Badge not found',
          });
        }
        if (error.message.includes('not unlocked')) {
          return res.status(400).json({
            success: false,
            message: 'Badge not unlocked yet',
          });
        }
        if (error.message.includes('already claimed')) {
          return res.status(400).json({
            success: false,
            message: 'Reward already claimed',
          });
        }
      }

      res.status(500).json({
        success: false,
        message: 'Failed to claim badge reward',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/badges/:badgeId
   * Get specific badge details with user progress
   */
  static async getBadgeDetails(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;
      const { badgeId } = req.params;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!badgeId) {
        return res.status(400).json({
          success: false,
          message: 'Badge ID is required',
        });
      }

      const badges = await BadgeService.getUserBadgesWithProgress(userId);
      const badge = badges.find((b) => b.id === badgeId);

      if (!badge) {
        return res.status(404).json({
          success: false,
          message: 'Badge not found',
        });
      }

      res.status(200).json({
        success: true,
        data: badge,
      });
    } catch (error) {
      console.error('Error getting badge details:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get badge details',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * POST /api/badges/check-progress
   * Manually trigger badge progress check
   */
  static async checkBadgeProgress(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const unlockedBadges = await BadgeService.checkAndUpdateBadgeProgress(userId);

      res.status(200).json({
        success: true,
        message: unlockedBadges.length > 0 
          ? `Unlocked ${unlockedBadges.length} badge(s)!` 
          : 'Badge progress updated',
        data: {
          unlockedBadges,
        },
      });
    } catch (error) {
      console.error('Error checking badge progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to check badge progress',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/badges/stats
   * Get badge statistics for user
   */
  static async getBadgeStats(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const badges = await BadgeService.getUserBadgesWithProgress(userId);

      // Group by category
      const byCategory = badges.reduce((acc, badge) => {
        if (!acc[badge.category]) {
          acc[badge.category] = {
            total: 0,
            unlocked: 0,
            claimed: 0,
          };
        }
        acc[badge.category].total++;
        if (badge.isUnlocked) acc[badge.category].unlocked++;
        if (badge.rewardClaimed) acc[badge.category].claimed++;
        return acc;
      }, {} as Record<string, { total: number; unlocked: number; claimed: number }>);

      // Group by tier
      const byTier = badges.reduce((acc, badge) => {
        if (!acc[badge.tier]) {
          acc[badge.tier] = {
            total: 0,
            unlocked: 0,
            claimed: 0,
          };
        }
        acc[badge.tier].total++;
        if (badge.isUnlocked) acc[badge.tier].unlocked++;
        if (badge.rewardClaimed) acc[badge.tier].claimed++;
        return acc;
      }, {} as Record<string, { total: number; unlocked: number; claimed: number }>);

      const stats = {
        overall: {
          total: badges.length,
          unlocked: badges.filter((b) => b.isUnlocked).length,
          locked: badges.filter((b) => !b.isUnlocked).length,
          claimed: badges.filter((b) => b.rewardClaimed).length,
          unclaimed: badges.filter((b) => b.isUnlocked && !b.rewardClaimed).length,
        },
        tickets: {
          earned: badges
            .filter((b) => b.rewardClaimed)
            .reduce((sum, b) => sum + b.ticketReward, 0),
          pending: badges
            .filter((b) => b.isUnlocked && !b.rewardClaimed)
            .reduce((sum, b) => sum + b.ticketReward, 0),
          potential: badges
            .filter((b) => !b.isUnlocked)
            .reduce((sum, b) => sum + b.ticketReward, 0),
        },
        byCategory,
        byTier,
      };

      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('Error getting badge stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get badge stats',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
