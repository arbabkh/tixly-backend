import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { differenceInMinutes } from 'date-fns';
import cloudinary from '../../lib/cloudinary';
import { MissionHooks } from '../../utils/missionHooks';
import { AdRewardService, AdRewardError } from '../../services/adRewardService';
import { StreakService } from '../../services/streakService';
import { getNextPackageForTickets } from '../../config/economics';


const prisma = new PrismaClient();
const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'secret';

function requiredXP(level) {
    return 10 * level * level;
}
  
function calculateLevelAndProgress(xp) {
    let level = 1;
    let totalXPForPrev = 0;

    while (xp >= totalXPForPrev + requiredXP(level)) {
        totalXPForPrev += requiredXP(level);
        level++;
    }

    const xpIntoLevel = xp - totalXPForPrev;
    const xpForCurrentLevel = requiredXP(level);
    const progress = xpIntoLevel / xpForCurrentLevel;

    return { level, progress };
}
  
export const checkDailyReward = async (req, res) => {
    const userId = req.user.userId;

    try {
        const result = await StreakService.claimDailyReward(userId);

        res.json({
            message: result.message,
            streakCount: result.currentStreak,
            currentStreak: result.currentStreak,
            longestStreak: result.longestStreak,
            ticketsGiven: result.ticketsGiven,
            alreadyClaimed: result.alreadyClaimed,
            streakBroken: result.streakBroken,
        });
    } catch (err) {
        console.error('Daily check error:', err);
        res.status(500).json({ error: 'Failed to check daily login' });
    }
};

export const createAdViewAndReward = async (req, res) => {
  const userId = req.user.userId;
  const adType = (req.body?.adType === 'PREMIUM' || req.body?.adType === 'SPONSORED')
    ? req.body.adType
    : 'STANDARD';
  const sponsorshipId = req.body?.sponsorshipId as string | undefined;

  try {
    const result = await AdRewardService.processAdWatch(userId, adType, { sponsorshipId });
    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof AdRewardError) {
      return res.status(err.statusCode).json({ error: err.message, ...err.extra });
    }
    console.error('Ad view error:', err);
    return res.status(500).json({ error: 'Failed to log ad view' });
  }
};

export const fetchUserProfile = async (req, res) => {
    const userId = req.user.userId;

    try {
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });
    
        if (!user) {
          return res.status(404).json({ error: 'User not found' });
        }
    
        // Count unspent tickets
        const ticketCount = await prisma.ticket.count({
          where: { userId, usedForRedemption: false },
        });

        // Get additional stats like login endpoint
        const totalAds = await prisma.adView.count({ where: { userId: user.id } });
        const totalWinnings = await prisma.lotteryWinner.aggregate({
          where: { userId: user.id },
          _sum: { prize: true },
        });

        const { level, progress } = calculateLevelAndProgress(user.xp);

        const [ticketsSpentCount, giftCardsClaimed, lotteryEntries] = await Promise.all([
          prisma.ticket.count({ where: { userId, usedForRedemption: true } }),
          prisma.claimedPackage.count({ where: { userId } }),
          prisma.lotteryEntry.count({ where: { userId } }),
        ]);

        const ticketsEarnedLifetime = user.totalTicketsEarned;
        const nextPackage = getNextPackageForTickets(ticketCount);

        res.json({
          user: {
            id: user.id,
            email: user.email,
            balance: user.balance,
            tickets: ticketCount,
            username: user.username,
            withdrawalThreshold: user.withdrawalThreshold,
            level,
            levelProgress: Number(progress.toFixed(2)),
            totalAds,
            totalWinnings: Number(totalWinnings._sum.prize || 0),
            avatarUrl: user.avatarUrl,
            isBanned: user.isBanned,
            isVerified: user.isVerified || false,
          },
          stats: {
            ticketsAvailable: ticketCount,
            ticketsEarnedLifetime,
            ticketsSpent: ticketsSpentCount,
            adsWatched: totalAds,
            giftCardsClaimed,
            currentStreak: user.currentStreak,
            longestStreak: user.longestStreak,
            lotteryEntriesCount: lotteryEntries,
            nextPackage,
            firstRewardPackageName: '$3',
          },
        });
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch profile' });
      }
};

export const getDetailedProfile = async (req, res) => { 
    const userId = req.user.userId;

    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          tickets: true,
        },
      });
  
      const totalAds = await prisma.adView.count({ where: { userId } });
      const totalWinnings = await prisma.lotteryWinner.aggregate({
        where: { userId },
        _sum: { prize: true },
      });
  
      const { level, progress } = calculateLevelAndProgress(user.xp);
  
      res.json({
        id: user.id,
        email: user.email,
        balance: user.balance,
        tickets: user.tickets.filter(t => !t.usedForRedemption).length,
        level,
        levelProgress: Number(progress.toFixed(2)),
        totalAds,
        totalWinnings: Number(totalWinnings._sum.prize || 0),
        withdrawalThreshold: user.withdrawalThreshold,
        avatarUrl: user.avatarUrl
      });
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      res.status(500).json({ error: 'Failed to fetch profile data' });
    }
}

export const gainXp = async (req, res) => {
    const userId = req.user.userId;

    try {
        await prisma.user.update({
        where: { id: userId },
        data: { xp: { increment: 1 } },
        });

        res.json({ success: true });
    } catch (err) {
        console.error('Failed to increment XP:', err);
        res.status(500).json({ error: 'Failed to gain XP' });
    }
}

export const getUserHistory = async (req, res) => {
    const userId = req.user.userId;

    try {
      const [adViews, tickets, entries, rewards] = await Promise.all([
        prisma.adView.findMany({
          where: { userId },
          orderBy: { watchedAt: 'desc' },
        }),
        prisma.ticket.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.lotteryEntry.findMany({
          where: { userId },
          include: {
            instance: {
              include: { room: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.lotteryWinner.findMany({
          where: { userId },
          include: {
            instance: {
              include: { room: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
      ]);
  
      const totalTicketsSpent = entries.length;
      const totalWins = rewards.length;
      const totalPrize = rewards.reduce((sum, r) => sum + r.prize, 0);
  
      res.json({
        adViews,
        tickets,
        entries: entries.map(e => ({
          instanceId: e.instanceId,
          drawTime: e.instance.drawTime,
          roomName: e.instance.room.name,
          createdAt: e.createdAt,
        })),
        rewards: rewards.map(r => ({
          instanceId: r.instanceId,
          drawTime: r.instance.drawTime,
          roomName: r.instance.room.name,
          prize: r.prize,
          createdAt: r.createdAt,
        })),
        summary: {
          totalTicketsEarned: tickets.length,
          totalTicketsSpent,
          totalWins,
          totalPrize,
          totalEntries: entries.length,
          totalAdsWatched: adViews.length,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch user history' });
    }
}

export const getUserAdHistory = async (req, res) => {
    try {
      const userId = req.user.userId;
      const ads = await prisma.adView.findMany({
        where: { userId },
        orderBy: { watchedAt: 'desc' },
      });
      res.json(ads);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to fetch ad history' });
    }
  };
  
export const getUserLotteryHistory =  async (req, res) => {
  try {
    const userId = req.user.userId;
    const entries = await prisma.lotteryEntry.findMany({
      where: { userId },
      include: {
          instance: {
            include: {
              room: true, // optional if you want room details too
            },
          },
        },
      orderBy: { createdAt: 'desc' },
    });
    res.json(entries);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch lottery history' });
  }
};
  
export const getUserRewardHistory =  async (req, res) => {
  try {
    const userId = req.user.userId;
    const rewards = await prisma.lotteryWinner.findMany({
      where: { userId },
      include: {
          instance: {
            include: {
              room: true, // optional if you want room details too
            },
          },
        },
      orderBy: { createdAt: 'desc' },
    });
    res.json(rewards);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch reward history' });
  }
};

export const updateUsername = async (req, res) => {
  const userId = req.user.userId;
  const { username } = req.body;

  if (!username || typeof username !== 'string') {
    return res.status(400).json({ error: 'Invalid username' });
  }

  const exists = await prisma.user.findUnique({ where: { username } });
  if (exists) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { username },
    });

    res.json({ success: true, username: user.username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update username' });
  }
}

export const updatePassword = async (req, res) => {
  const userId = req.user.userId;
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) return res.status(401).json({ error: 'Current password is incorrect' });

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters long' });
  }

  const hashed = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  });

  res.json({ success: true, message: 'Password updated' });
};

export const updateAvatar = async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
    try {
      const stream = cloudinary.uploader.upload_stream({ folder: 'tixly' }, async (error, result) => {
        if (error) {
          console.error('Cloudinary error:', error);
          return res.status(500).json({ error: 'Cloudinary upload failed' });
        }
  
        await prisma.user.update({
          where: { id: req.user.userId },
          data: { avatarUrl: result.secure_url },
        });
  
        return res.json({ success: true, avatarUrl: result.secure_url });
      });
  
      stream.end(req.file.buffer);
    } catch (err) {
      console.error('Upload failed:', err);
      return res.status(500).json({ error: 'Server error during upload' });
    }
};

// Notification Preferences Endpoints

export const getNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        emailNotificationsEnabled: true,
        pushNotificationsEnabled: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      preferences: {
        emailNotifications: user.emailNotificationsEnabled,
        pushNotifications: user.pushNotificationsEnabled
      }
    });
  } catch (error) {
    console.error('Error fetching notification preferences:', error);
    res.status(500).json({ error: 'Failed to fetch notification preferences' });
  }
};

export const updateNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { emailNotifications, pushNotifications } = req.body;

    // Validate input
    if (typeof emailNotifications !== 'boolean' && typeof pushNotifications !== 'boolean') {
      return res.status(400).json({ 
        error: 'At least one notification preference must be provided as a boolean value' 
      });
    }

    // Build update object with only provided fields
    const updateData: any = {};
    if (typeof emailNotifications === 'boolean') {
      updateData.emailNotificationsEnabled = emailNotifications;
    }
    if (typeof pushNotifications === 'boolean') {
      updateData.pushNotificationsEnabled = pushNotifications;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        emailNotificationsEnabled: true,
        pushNotificationsEnabled: true
      }
    });

    res.json({
      success: true,
      message: 'Notification preferences updated successfully',
      preferences: {
        emailNotifications: updatedUser.emailNotificationsEnabled,
        pushNotifications: updatedUser.pushNotificationsEnabled
      }
    });
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    res.status(500).json({ error: 'Failed to update notification preferences' });
  }
};

export const updateEmailNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ 
        error: 'enabled field must be a boolean value' 
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { emailNotificationsEnabled: enabled },
      select: {
        emailNotificationsEnabled: true,
        pushNotificationsEnabled: true
      }
    });

    res.json({
      success: true,
      message: `Email notifications ${enabled ? 'enabled' : 'disabled'} successfully`,
      preferences: {
        emailNotifications: updatedUser.emailNotificationsEnabled,
        pushNotifications: updatedUser.pushNotificationsEnabled
      }
    });
  } catch (error) {
    console.error('Error updating email notifications:', error);
    res.status(500).json({ error: 'Failed to update email notifications' });
  }
};

export const updatePushNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({ 
        error: 'enabled field must be a boolean value' 
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { pushNotificationsEnabled: enabled },
      select: {
        emailNotificationsEnabled: true,
        pushNotificationsEnabled: true
      }
    });

    // If push notifications are disabled, optionally deactivate user devices
    if (!enabled) {
      await prisma.userDevice.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false }
      });
    }

    res.json({
      success: true,
      message: `Push notifications ${enabled ? 'enabled' : 'disabled'} successfully`,
      preferences: {
        emailNotifications: updatedUser.emailNotificationsEnabled,
        pushNotifications: updatedUser.pushNotificationsEnabled
      }
    });
  } catch (error) {
    console.error('Error updating push notifications:', error);
    res.status(500).json({ error: 'Failed to update push notifications' });
  }
};

// Account Deletion Endpoint (Apple Requirement)



export const getAccountDeletionInfo = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Get user data summary for deletion preview
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        username: true,
        balance: true,
        createdAt: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check for blocking conditions
    const [pendingWithdrawals, recentEntries, totalEntries, totalWins] = await Promise.all([
      prisma.withdrawalRequest.count({
        where: { 
          userId,
          status: { in: ['PENDING', 'PROCESSING'] }
        }
      }),
      prisma.lotteryEntry.count({
        where: {
          userId,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      }),
      prisma.lotteryEntry.count({ where: { userId } }),
      prisma.lotteryWinner.count({ where: { userId } })
    ]);

    const canDelete = pendingWithdrawals === 0 && recentEntries === 0;

    res.json({
      success: true,
      account: {
        email: user.email,
        username: user.username,
        balance: user.balance,
        memberSince: user.createdAt
      },
      deletionStatus: {
        canDelete,
        blockingFactors: {
          pendingWithdrawals,
          recentEntries
        }
      },
      preservedData: {
        lotteryEntries: totalEntries,
        lotteryWins: totalWins,
        description: 'These records will be anonymized but preserved for legal compliance'
      },
      requirements: {
        confirmationText: 'DELETE MY ACCOUNT',
        waitPeriod: recentEntries > 0 ? '30 days from last lottery entry' : null
      }
    });

  } catch (error) {
    console.error('Error getting account deletion info:', error);
    res.status(500).json({ error: 'Failed to get account deletion information' });
  }
};

export const deleteUserAccount = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { reason, feedback } = req.body;

    // Get account info for response
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, username: true }
    });

    // Perform the deletion in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Anonymize/delete personal data (GDPR compliance)
      await tx.user.update({
        where: { id: userId },
        data: {
          email: `deleted_user_${Date.now()}@vinty.com`,
          password: 'DELETED',
          username: `deleted_user_${Date.now()}`,
          avatarUrl: null,
          isBanned: true, // Prevent any future access
        }
      });

      // 2. Delete sensitive personal data
      await tx.userDevice.deleteMany({ where: { userId } });
      await tx.pushNotification.deleteMany({ where: { userId } });
      
      // 3. Keep transaction history for legal compliance but anonymize
      // (Lottery entries, winners, gift card redemptions stay for audit)
      
      console.log(`✅ User account ${userId} deleted successfully`);
      console.log(`📋 Deletion reason: ${reason || 'Not provided'}`);
      console.log(`💬 User feedback: ${feedback || 'Not provided'}`);
    });

    res.json({
      success: true,
      message: 'Account deleted successfully',
      deletedUser: user?.username || 'Unknown',
      deletionTimestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error deleting user account:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to delete account'
    });
  }
};

// New endpoint: Convert tickets to gems
export const convertTicketsToGems = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { ticketCount } = req.body;

    // Input validation
    if (!ticketCount || ticketCount < 1) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid ticket count. Must be at least 1.' 
      });
    }

    if (ticketCount > 1000) {
      return res.status(400).json({ 
        success: false,
        error: 'Maximum 1000 tickets can be converted at once.' 
      });
    }

    // Conversion rate: 1 ticket = 2.5 gems (can be adjusted)
    const CONVERSION_RATE = 2.5;
    const gemsToAdd = Math.floor(ticketCount * CONVERSION_RATE);

    // Perform conversion in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Check if user has enough unused tickets
      const availableTickets = await tx.ticket.findMany({
        where: { 
          userId, 
          usedForRedemption: false 
        },
        take: ticketCount,
        orderBy: { createdAt: 'asc' } // Use oldest tickets first (FIFO)
      });

      if (availableTickets.length < ticketCount) {
        throw new Error(`Insufficient tickets. You have ${availableTickets.length} available, but requested to convert ${ticketCount}.`);
      }

      // 2. Mark tickets as "used" by setting usedForRedemption to true
      const ticketIds = availableTickets.map(ticket => ticket.id);
      await tx.ticket.updateMany({
        where: { id: { in: ticketIds } },
        data: { usedForRedemption: true }
      });

      // 3. Add gems to user balance
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: gemsToAdd } }
      });

      // 4. Create conversion record (optional - for tracking)
      // This could be a new model later if needed for analytics
      console.log(`💎 User ${userId} converted ${ticketCount} tickets to ${gemsToAdd} gems`);

      return {
        ticketsConverted: ticketCount,
        gemsReceived: gemsToAdd,
        newBalance: updatedUser.balance,
        conversionRate: CONVERSION_RATE
      };
    });

    res.json({
      success: true,
      message: `Successfully converted ${ticketCount} tickets to ${gemsToAdd} gems!`,
      ...result
    });

  } catch (error) {
    console.error('❌ Error converting tickets to gems:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to convert tickets to gems'
    });
  }
};

// Get ticket conversion info (rates, available tickets, etc.)
export const getTicketConversionInfo = async (req, res) => {
  try {
    const userId = req.user.userId;
    const CONVERSION_RATE = 2.5;

    // Get user's available tickets
    const availableTickets = await prisma.ticket.count({
      where: { 
        userId, 
        usedForRedemption: false 
      }
    });

    // Get user's current balance
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { balance: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      conversionInfo: {
        availableTickets,
        currentGemBalance: user.balance,
        conversionRate: CONVERSION_RATE,
        maxConvertibleTickets: Math.min(availableTickets, 1000),
        estimatedGems: {
          "10 tickets": Math.floor(10 * CONVERSION_RATE),
          "50 tickets": Math.floor(50 * CONVERSION_RATE),
          "100 tickets": Math.floor(100 * CONVERSION_RATE),
          "All tickets": Math.floor(availableTickets * CONVERSION_RATE)
        }
      }
    });

  } catch (error) {
    console.error('❌ Error getting conversion info:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to get conversion info'
    });
  }
};