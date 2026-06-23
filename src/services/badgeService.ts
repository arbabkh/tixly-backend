import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class BadgeService {
  /**
   * Check and update badge progress for a user based on their stats
   * This should be called whenever user stats change (ad watch, mission complete, etc.)
   */
  static async checkAndUpdateBadgeProgress(userId: string) {
    try {
      // Get user stats
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          totalAdsWatched: true,
          totalTicketsEarned: true,
          currentStreak: true,
          longestStreak: true,
          totalMissionsCompleted: true,
          totalReferrals: true,
          createdAt: true,
        },
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Use live counts for ads watched (for users created before this field was added)
      const actualAdsWatched = await prisma.adView.count({ where: { userId } });
      const actualTicketsEarned = user.totalTicketsEarned;

      // Get all active badges
      const badges = await prisma.badge.findMany({
        where: { 
          isActive: true
        },
      });

      const unlockedBadges: string[] = [];

      for (const badge of badges) {
        // Get or create user badge progress
        let userBadge = await prisma.userBadge.findUnique({
          where: {
            userId_badgeId: {
              userId,
              badgeId: badge.id,
            },
          },
        });

        if (!userBadge) {
          userBadge = await prisma.userBadge.create({
            data: {
              userId,
              badgeId: badge.id,
              progress: 0,
            },
          });
        }

        // Skip if already unlocked
        if (userBadge.isUnlocked) continue;

        // Calculate progress based on badge type
        let currentProgress = 0;

        switch (badge.requirementType) {
          case 'ADS_WATCHED':
            currentProgress = actualAdsWatched;
            break;
          case 'TICKETS_EARNED':
            currentProgress = actualTicketsEarned;
            break;
          case 'STREAK_DAYS':
            currentProgress = Math.max(user.currentStreak, user.longestStreak);
            break;
          case 'MISSIONS_COMPLETED':
            currentProgress = user.totalMissionsCompleted;
            break;
          case 'REFERRALS':
            currentProgress = user.totalReferrals;
            break;
          case 'JOINED_BEFORE_YEAR':
            currentProgress = user.createdAt.getFullYear();
            break;
          case 'GIFT_CARD_REDEEMED':
            // This will be checked separately when gift card is redeemed
            continue;
          case 'LOGIN_BEFORE_HOUR_DAYS':
          case 'LOGIN_AFTER_HOUR_DAYS':
            // These are tracked separately
            continue;
          default:
            continue;
        }

        // Update progress
        await prisma.userBadge.update({
          where: { id: userBadge.id },
          data: { progress: currentProgress },
        });

        // Check if badge should be unlocked
        let shouldUnlock = false;

        if (badge.requirementType === 'JOINED_BEFORE_YEAR') {
          shouldUnlock = currentProgress < badge.requirementValue;
        } else {
          shouldUnlock = currentProgress >= badge.requirementValue;
        }

        console.log(`🔍 Badge: ${badge.name}, Type: ${badge.requirementType}, Progress: ${currentProgress}, Required: ${badge.requirementValue}, ShouldUnlock: ${shouldUnlock}`);

        if (shouldUnlock) {
          console.log(`🎉 Unlocking badge: ${badge.name}`);
          await this.unlockBadge(userId, badge.id);
          unlockedBadges.push(badge.name);
        }
      }

      return unlockedBadges;
    } catch (error) {
      console.error('Error checking badge progress:', error);
      throw error;
    }
  }

  /**
   * Unlock a badge for a user
   */
  static async unlockBadge(userId: string, badgeId: string) {
    try {
      const badge = await prisma.badge.findUnique({
        where: { id: badgeId },
      });

      if (!badge) {
        throw new Error('Badge not found');
      }

      const userBadge = await prisma.userBadge.update({
        where: {
          userId_badgeId: {
            userId,
            badgeId,
          },
        },
        data: {
          isUnlocked: true,
          unlockedAt: new Date(),
        },
      });

      // Create notification for badge unlock
      await prisma.pushNotification.create({
        data: {
          userId,
          type: 'LEVEL_UP', // Using existing type for now
          title: `Badge Unlocked: ${badge.name}! 🎉`,
          body: `You've earned the ${badge.name} badge! Claim your ${badge.ticketReward} ticket reward.`,
          referenceId: badgeId,
        },
      });

      return userBadge;
    } catch (error) {
      console.error('Error unlocking badge:', error);
      throw error;
    }
  }

  /**
   * Claim badge reward (tickets)
   */
  static async claimBadgeReward(userId: string, badgeId: string) {
    try {
      const userBadge = await prisma.userBadge.findUnique({
        where: {
          userId_badgeId: {
            userId,
            badgeId,
          },
        },
        include: {
          badge: true,
        },
      });

      if (!userBadge) {
        throw new Error('Badge not found for user');
      }

      if (!userBadge.isUnlocked) {
        throw new Error('Badge not unlocked yet');
      }

      if (userBadge.rewardClaimed) {
        throw new Error('Reward already claimed');
      }

      // Award tickets using transaction
      await prisma.$transaction(async (tx) => {
        // Create tickets
        const ticketsToCreate = [];
        for (let i = 0; i < userBadge.badge.ticketReward; i++) {
          ticketsToCreate.push({
            userId,
            source: 'BADGE',
          });
        }

        await tx.ticket.createMany({
          data: ticketsToCreate,
        });

        // Update user stats
        await tx.user.update({
          where: { id: userId },
          data: {
            totalTicketsEarned: {
              increment: userBadge.badge.ticketReward,
            },
          },
        });

        // Mark badge reward as claimed
        await tx.userBadge.update({
          where: { id: userBadge.id },
          data: {
            rewardClaimed: true,
            claimedAt: new Date(),
          },
        });
      });

      return {
        success: true,
        ticketsAwarded: userBadge.badge.ticketReward,
        badge: userBadge.badge,
      };
    } catch (error) {
      console.error('Error claiming badge reward:', error);
      throw error;
    }
  }

  /**
   * Get all badges for a user with progress
   */
  static async getUserBadgesWithProgress(userId: string) {
    try {
      const badges = await prisma.badge.findMany({
        where: { isActive: true },
        include: {
          userBadges: {
            where: { userId },
          },
        },
        orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }],
      });

      return badges.map((badge) => {
        const userBadge = badge.userBadges[0];

        return {
          id: badge.id,
          name: badge.name,
          description: badge.description,
          category: badge.category,
          tier: badge.tier,
          requirementType: badge.requirementType,
          requirementValue: badge.requirementValue,
          ticketReward: badge.ticketReward,
          specialReward: badge.specialReward,
          iconUrl: badge.iconUrl,
          isHidden: badge.isHidden,
          progress: userBadge?.progress || 0,
          isUnlocked: userBadge?.isUnlocked || false,
          unlockedAt: userBadge?.unlockedAt || null,
          rewardClaimed: userBadge?.rewardClaimed || false,
          claimedAt: userBadge?.claimedAt || null,
        };
      });
    } catch (error) {
      console.error('Error getting user badges:', error);
      throw error;
    }
  }

  /**
   * Get badge gallery (all badges, locked ones shown as grayed)
   */
  static async getBadgeGallery(userId: string) {
    try {
      const badges = await this.getUserBadgesWithProgress(userId);

      // Group by category
      const gallery = {
        AD_ENGAGEMENT: badges.filter((b) => b.category === 'AD_ENGAGEMENT'),
        TICKET_COLLECTION: badges.filter((b) => b.category === 'TICKET_COLLECTION'),
        DAILY_STREAKS: badges.filter((b) => b.category === 'DAILY_STREAKS'),
        MISSIONS_CHALLENGES: badges.filter((b) => b.category === 'MISSIONS_CHALLENGES'),
        SOCIAL_REFERRALS: badges.filter((b) => b.category === 'SOCIAL_REFERRALS'),
        GIFT_CARD_MILESTONES: badges.filter((b) => b.category === 'GIFT_CARD_MILESTONES'),
        HIDDEN_SURPRISE: badges.filter((b) => b.category === 'HIDDEN_SURPRISE' && !b.isHidden || b.isUnlocked),
      };

      return gallery;
    } catch (error) {
      console.error('Error getting badge gallery:', error);
      throw error;
    }
  }

  /**
   * Check if user earned time-based badges (Early Bird, Night Owl)
   */
  static async checkTimeBasedBadges(userId: string, loginHour: number) {
    try {
      const badges = await prisma.badge.findMany({
        where: {
          isActive: true,
          requirementType: {
            in: ['LOGIN_BEFORE_HOUR_DAYS', 'LOGIN_AFTER_HOUR_DAYS'],
          },
        },
      });

      for (const badge of badges) {
        const targetHour = badge.requirementValue;

        // Early Bird: before 9 AM
        if (badge.requirementType === 'LOGIN_BEFORE_HOUR_DAYS' && loginHour < targetHour) {
          // Increment progress (requires 3 days)
          const userBadge = await prisma.userBadge.upsert({
            where: {
              userId_badgeId: {
                userId,
                badgeId: badge.id,
              },
            },
            create: {
              userId,
              badgeId: badge.id,
              progress: 1,
            },
            update: {
              progress: {
                increment: 1,
              },
            },
          });

          if (userBadge.progress >= 3 && !userBadge.isUnlocked) {
            await this.unlockBadge(userId, badge.id);
          }
        }

        // Night Owl: after 10 PM (22:00)
        if (badge.requirementType === 'LOGIN_AFTER_HOUR_DAYS' && loginHour >= targetHour) {
          const userBadge = await prisma.userBadge.upsert({
            where: {
              userId_badgeId: {
                userId,
                badgeId: badge.id,
              },
            },
            create: {
              userId,
              badgeId: badge.id,
              progress: 1,
            },
            update: {
              progress: {
                increment: 1,
              },
            },
          });

          if (userBadge.progress >= 3 && !userBadge.isUnlocked) {
            await this.unlockBadge(userId, badge.id);
          }
        }
      }
    } catch (error) {
      console.error('Error checking time-based badges:', error);
      throw error;
    }
  }

  /**
   * Check gift card redemption badges based on CUMULATIVE total redeemed value
   */
  static async checkGiftCardBadge(userId: string) {
    try {
      // Calculate total value of ALL redeemed gift cards for this user
      const redemptions = await prisma.redeemedGiftCard.findMany({
        where: { userId },
        include: {
          giftCard: {
            include: {
              package: true,
            },
          },
        },
      });

      // Sum up the total redeemed value
      const totalRedeemedValue = redemptions.reduce(
        (sum, redemption) => sum + redemption.giftCard.package.value,
        0
      );

      console.log(`💳 User ${userId} total redeemed: $${totalRedeemedValue}`);

      // Get all gift card badges
      const badges = await prisma.badge.findMany({
        where: {
          isActive: true,
          requirementType: 'GIFT_CARD_REDEEMED',
        },
        orderBy: {
          requirementValue: 'asc', // Check from lowest to highest
        },
      });

      const unlockedBadges: string[] = [];

      for (const badge of badges) {
        // Check if user has reached this milestone
        if (totalRedeemedValue >= badge.requirementValue) {
          // Get or create user badge
          let userBadge = await prisma.userBadge.findUnique({
            where: {
              userId_badgeId: {
                userId,
                badgeId: badge.id,
              },
            },
          });

          // If badge doesn't exist yet or not unlocked, unlock it
          if (!userBadge) {
            userBadge = await prisma.userBadge.create({
              data: {
                userId,
                badgeId: badge.id,
                progress: totalRedeemedValue,
                isUnlocked: false,
              },
            });
          }

          // Update progress
          await prisma.userBadge.update({
            where: { id: userBadge.id },
            data: { progress: totalRedeemedValue },
          });

          // Unlock if not already unlocked
          if (!userBadge.isUnlocked) {
            await this.unlockBadge(userId, badge.id);
            unlockedBadges.push(badge.name);
            console.log(`🎉 Badge unlocked: ${badge.name} ($${badge.requirementValue} milestone)`);
          }
        }
      }

      return unlockedBadges;
    } catch (error) {
      console.error('Error checking gift card badge:', error);
      throw error;
    }
  }
}
