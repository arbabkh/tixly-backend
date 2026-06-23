import { PrismaClient } from '@prisma/client';
import { startOfDay, endOfDay } from 'date-fns';

const prisma = new PrismaClient();

export class MissionsService {
  // Initialize continuous missions for a user
  static async initializeContinuousMissions(userId: string) {
    try {
      // Get all continuous missions
      const continuousMissions = await prisma.mission.findMany({
        where: {
          type: 'CONTINUOUS',
          isActive: true
        },
        orderBy: { sequenceOrder: 'asc' }
      });

      // Get existing progress for this user
      const existingProgress = await prisma.userMissionProgress.findMany({
        where: {
          userId,
          missionId: {
            in: continuousMissions.map(m => m.id)
          }
        }
      });

      const existingMissionIds = new Set(existingProgress.map(p => p.missionId));

      // Create progress for missions that don't have it yet
      const progressToCreate = continuousMissions
        .filter(mission => !existingMissionIds.has(mission.id))
        .map(mission => ({
          userId,
          missionId: mission.id,
          progress: 0,
          lifetimeProgress: 0,
          completed: false,
          claimed: false
        }));

      if (progressToCreate.length > 0) {
        await prisma.userMissionProgress.createMany({
          data: progressToCreate,
          skipDuplicates: true
        });
      }
    } catch (error) {
      console.error('Error initializing continuous missions:', error);
    }
  }

  // Initialize daily missions for a user
  static async initializeDailyMissions(userId: string) {
    try {
      const today = startOfDay(new Date());
      const endToday = endOfDay(new Date());

      console.log(`🔍 Looking for daily missions between ${today} and ${endToday}`);

      // Get today's daily missions
      const dailyMissions = await prisma.mission.findMany({
        where: {
          type: 'DAILY',
          isActive: true,
          expiresAt: { gte: today, lte: endToday }
        }
      });

      console.log(`📋 Found ${dailyMissions.length} daily missions for today`);

      // Get existing progress for today's missions
      const existingProgress = await prisma.userMissionProgress.findMany({
        where: {
          userId,
          missionId: {
            in: dailyMissions.map(m => m.id)
          }
        }
      });

      const existingMissionIds = new Set(existingProgress.map(p => p.missionId));

      // Create progress for missions that don't have it yet
      const progressToCreate = dailyMissions
        .filter(mission => !existingMissionIds.has(mission.id))
        .map(mission => ({
          userId,
          missionId: mission.id,
          progress: 0,
          lifetimeProgress: 0,
          completed: false,
          claimed: false
        }));

      if (progressToCreate.length > 0) {
        await prisma.userMissionProgress.createMany({
          data: progressToCreate,
          skipDuplicates: true
        });
      }
    } catch (error) {
      console.error('Error initializing daily missions:', error);
    }
  }

  // Update user's daily stats
  static async updateDailyStats(userId: string, action: 'WATCH_ADS') {
    try {
      const today = startOfDay(new Date());
      console.log(`📊 [updateDailyStats] Updating stats for user ${userId}, action: ${action}`);

      // Get or create today's stats
      let dailyStats = await prisma.userDailyStats.findFirst({
        where: {
          userId,
          date: today
        }
      });

      if (!dailyStats) {
        console.log(`📊 [updateDailyStats] No daily stats found, creating new record`);
        dailyStats = await prisma.userDailyStats.create({
          data: {
            userId,
            date: today,
            adsWatchedToday: 0,
            roomsJoinedToday: 0,
            bronzeRoomsJoined: 0,
            silverRoomsJoined: 0,
            goldRoomsJoined: 0,
            platinumRoomsJoined: 0
          }
        });
        console.log(`✅ [updateDailyStats] Created new daily stats record`);
      } else {
        console.log(`✅ [updateDailyStats] Found existing daily stats - adsWatchedToday: ${dailyStats.adsWatchedToday}`);
      }

      // Update stats based on action
      const updateData: any = {};

      if (action === 'WATCH_ADS') {
        updateData.adsWatchedToday = dailyStats.adsWatchedToday + 1;
        console.log(`📈 [updateDailyStats] Incrementing adsWatchedToday: ${dailyStats.adsWatchedToday} → ${updateData.adsWatchedToday}`);
      }
      // JOIN_ROOM action is no longer used (rooms removed)

      await prisma.userDailyStats.update({
        where: { id: dailyStats.id },
        data: updateData
      });

      console.log(`✅ [updateDailyStats] Daily stats updated successfully`);
      return dailyStats;
    } catch (error) {
      console.error('Error updating daily stats:', error);
      throw error;
    }
  }

  // Check and update mission progress
  /** Daily missions that track login streak (MAINTAIN_STREAK). */
  static async updateStreakMissionProgress(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { currentStreak: true },
      });
      if (!user) return;

      const today = startOfDay(new Date());
      const progressRows = await prisma.userMissionProgress.findMany({
        where: {
          userId,
          completed: false,
          mission: {
            isActive: true,
            action: 'MAINTAIN_STREAK',
            type: 'DAILY',
            expiresAt: { gte: today },
          },
        },
        include: { mission: true },
      });

      for (const progress of progressRows) {
        const newProgress = user.currentStreak;
        const completed = newProgress >= progress.mission.target;
        await prisma.userMissionProgress.update({
          where: { id: progress.id },
          data: {
            progress: newProgress,
            completed,
            completedAt: completed && !progress.completed ? new Date() : progress.completedAt,
          },
        });
      }
    } catch (error) {
      console.error('Error updating streak missions:', error);
    }
  }

  static async updateMissionProgress(userId: string, action: 'WATCH_ADS' | 'INVITE') {
    try {
      console.log(`\n🎯 [updateMissionProgress] Starting for user ${userId} with action: ${action}`);

      // Update daily stats first
      if (action === 'WATCH_ADS') {
        console.log(`📊 [updateMissionProgress] Updating daily stats for WATCH_ADS`);
        await this.updateDailyStats(userId, action);
      }

      // Get user's current daily stats
      const today = startOfDay(new Date());
      const dailyStats = await prisma.userDailyStats.findFirst({
        where: {
          userId,
          date: today
        }
      });

      console.log(`📊 [updateMissionProgress] Daily stats - adsWatchedToday: ${dailyStats?.adsWatchedToday || 0}`);

      if (!dailyStats) {
        console.log(`⚠️ [updateMissionProgress] No daily stats found for today, returning`);
        return;
      }

      // Get user's active mission progress
      console.log(`🔍 [updateMissionProgress] Fetching active missions for user ${userId}`);
      const activeMissions = await prisma.userMissionProgress.findMany({
        where: {
          userId,
          completed: false,
          mission: {
            isActive: true,
            OR: [
              { type: 'CONTINUOUS' },
              {
                type: 'DAILY',
                expiresAt: { gte: new Date() }
              }
            ]
          }
        },
        include: { mission: true }
      });

      console.log(`📋 [updateMissionProgress] Found ${activeMissions.length} active missions`);

      // Update progress for relevant missions
      for (const progress of activeMissions) {
        const mission = progress.mission;
        let shouldUpdate = false;
        let newProgress = progress.progress;
        let newLifetimeProgress = progress.lifetimeProgress;

        console.log(`\n  📌 Mission: ${mission.title}`);
        console.log(`     Type: ${mission.type}, Action: ${mission.action}`);
        console.log(`     Current Progress: ${progress.progress}/${mission.target}`);

        if (mission.action === action) {
          console.log(`     ✅ Action matches! (${action})`);

          if (action === 'WATCH_ADS') {
            // For CONTINUOUS missions: track cumulative lifetime progress
            // For DAILY missions: track daily progress
            if (mission.type === 'CONTINUOUS') {
              // Increment lifetime progress by 1 for each ad watched
              newLifetimeProgress = progress.lifetimeProgress + 1;
              newProgress = newLifetimeProgress;
              console.log(`     📈 CONTINUOUS: Incrementing lifetime progress to ${newLifetimeProgress}`);
            } else {
              // For DAILY missions: use today's count
              newProgress = dailyStats.adsWatchedToday;
              console.log(`     📈 DAILY: Setting progress to adsWatchedToday (${newProgress})`);
            }
            shouldUpdate = true;
          } else if (action === 'INVITE') {
            // INVITE missions increment progress
            newProgress = progress.progress + 1;
            if (mission.type === 'CONTINUOUS') {
              newLifetimeProgress = progress.lifetimeProgress + 1;
            }
            console.log(`     📈 INVITE: Incrementing progress to ${newProgress}`);
            shouldUpdate = true;
          }
        } else {
          console.log(`     ❌ Action doesn't match (mission: ${mission.action}, action: ${action})`);
        }

        if (shouldUpdate && (newProgress !== progress.progress || newLifetimeProgress !== progress.lifetimeProgress)) {
          const completed = newProgress >= mission.target;
          console.log(`     💾 Updating: progress ${progress.progress} → ${newProgress}, lifetime ${progress.lifetimeProgress} → ${newLifetimeProgress}`);

          await prisma.userMissionProgress.update({
            where: { id: progress.id },
            data: {
              progress: newProgress,
              lifetimeProgress: newLifetimeProgress,
              completed,
              completedAt: completed && !progress.completed ? new Date() : progress.completedAt
            }
          });

          console.log(`     ✅ Mission progress updated!`);

          // If continuous mission completed, activate next in sequence
          if (completed && mission.type === 'CONTINUOUS') {
            await this.activateNextContinuousMission(userId, mission);
          }
        } else if (shouldUpdate) {
          console.log(`     ⏭️  No change needed (progress already at ${newProgress})`);
        }
      }
    } catch (error) {
      console.error('Error updating mission progress:', error);
      throw error;
    }
  }

  // Activate next mission in continuous ladder
  static async activateNextContinuousMission(userId: string, completedMission: any) {
    try {
      const nextMission = await prisma.mission.findFirst({
        where: {
          action: completedMission.action,
          type: 'CONTINUOUS',
          sequenceOrder: completedMission.sequenceOrder + 1,
          isActive: true
        }
      });

      if (nextMission) {
        // Check if user already has progress for this mission
        const existingProgress = await prisma.userMissionProgress.findFirst({
          where: {
            userId,
            missionId: nextMission.id
          }
        });

        if (!existingProgress) {
          await prisma.userMissionProgress.create({
            data: {
              userId,
              missionId: nextMission.id,
              progress: 0,
              completed: false,
              claimed: false
            }
          });
        }
      }
    } catch (error) {
      console.error('Error activating next continuous mission:', error);
    }
  }

  // Claim mission reward
  static async claimMissionReward(userId: string, missionProgressId: string) {
    try {
      const progress = await prisma.userMissionProgress.findUnique({
        where: { id: missionProgressId },
        include: { mission: true }
      });

      if (!progress || progress.userId !== userId) {
        throw new Error('Mission progress not found or not owned by user');
      }

      if (!progress.completed) {
        throw new Error('Mission not completed yet');
      }

      if (progress.claimed) {
        throw new Error('Reward already claimed');
      }

      const mission = progress.mission;

      // Award tickets
      if (mission.rewardTickets > 0) {
        await prisma.ticket.createMany({
          data: Array.from({ length: mission.rewardTickets }).map(() => ({
            userId,
            source: 'MISSION'
          }))
        });
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          totalMissionsCompleted: { increment: 1 },
          ...(mission.rewardTickets > 0
            ? { totalTicketsEarned: { increment: mission.rewardTickets } }
            : {}),
        },
      });

      await prisma.userMissionProgress.update({
        where: { id: missionProgressId },
        data: {
          claimed: true,
          claimedAt: new Date(),
        },
      });

      return {
        rewardTickets: mission.rewardTickets,
        rewardGems: 0,
      };
    } catch (error) {
      console.error('Error claiming mission reward:', error);
      throw error;
    }
  }

  // Get user's missions with progress
  static async getUserMissions(userId: string) {
    try {
      // Initialize missions if needed
      await this.initializeContinuousMissions(userId);
      await this.initializeDailyMissions(userId);

      const today = startOfDay(new Date());
      const endToday = endOfDay(new Date());

      console.log(`🔍 getUserMissions - Looking for missions between ${today} and ${endToday}`);

      // Get all active missions
      const allMissions = await prisma.mission.findMany({
        where: {
          isActive: true,
          OR: [
            { type: 'CONTINUOUS' },
            {
              type: 'DAILY',
              expiresAt: { gte: today, lte: endToday }
            }
          ]
        },
        orderBy: [
          { type: 'asc' },
          { sequenceOrder: 'asc' }
        ]
      });

      console.log(`📋 getUserMissions - Found ${allMissions.length} total missions (${allMissions.filter(m => m.type === 'CONTINUOUS').length} continuous, ${allMissions.filter(m => m.type === 'DAILY').length} daily)`);

      // Get user's progress for all missions
      const userProgress = await prisma.userMissionProgress.findMany({
        where: {
          userId,
          missionId: {
            in: allMissions.map(m => m.id)
          }
        }
      });

      // Create a map for quick lookup
      const progressMap = new Map(userProgress.map(p => [p.missionId, p]));

      // Group by mission type
      const grouped = {
        continuous: {
          adWatching: [],
          roomEntry: []
        },
        daily: []
      };

      allMissions.forEach(mission => {
        const progress = progressMap.get(mission.id);

        const missionData = {
          id: progress?.id || null,
          missionId: mission.id,
          title: mission.title,
          description: mission.description,
          action: mission.action,
          target: mission.target,
          progress: progress?.progress || 0,
          lifetimeProgress: progress?.lifetimeProgress || 0,
          completed: progress?.completed || false,
          claimed: progress?.claimed || false,
          rewardTickets: mission.rewardTickets,
          rewardGems: mission.rewardGems,
          sequenceOrder: mission.sequenceOrder,
          expiresAt: mission.expiresAt,
          isAvailable: true,
          isInProgress: (progress?.progress || 0) > 0 && !progress?.completed,
          isCompleted: progress?.completed || false,
          isClaimed: progress?.claimed || false
        };

        if (mission.type === 'CONTINUOUS') {
          if (mission.action === 'WATCH_ADS') {
            grouped.continuous.adWatching.push(missionData);
          } else if (mission.action === 'JOIN_ROOM') {
            grouped.continuous.roomEntry.push(missionData);
          }
        } else if (mission.type === 'DAILY') {
          grouped.daily.push(missionData);
        }
      });

      return grouped;
    } catch (error) {
      console.error('Error getting user missions:', error);
      throw error;
    }
  }

  // Reset daily progress (called by cron job at midnight UTC)
  static async resetDailyProgress() {
    try {
      console.log('🔄 Resetting daily mission progress...');

      // 1. Reset daily stats for all users (set all daily counters to 0)
      console.log('📊 Resetting daily stats for all users...');
      const today = startOfDay(new Date());

      await prisma.userDailyStats.deleteMany({
        where: {
          date: {
            lt: today // Delete old daily stats
          }
        }
      });

      // 2. Reset daily mission progress (set progress to 0 for all daily missions)
      console.log('📋 Resetting daily mission progress...');
      const today_start = startOfDay(new Date());
      const today_end = endOfDay(new Date());

      // Get all daily missions for today
      const dailyMissions = await prisma.mission.findMany({
        where: {
          type: 'DAILY',
          expiresAt: { gte: today_start, lte: today_end }
        }
      });

      // Reset progress for today's daily missions
      if (dailyMissions.length > 0) {
        await prisma.userMissionProgress.updateMany({
          where: {
            missionId: {
              in: dailyMissions.map(m => m.id)
            },
            completed: false
          },
          data: {
            progress: 0,
            lifetimeProgress: 0
          }
        });
      }

      // 3. Delete expired daily missions and their progress
      console.log('🗑️ Cleaning up expired daily missions...');
      await prisma.userMissionProgress.deleteMany({
        where: {
          mission: {
            type: 'DAILY',
            expiresAt: { lt: today_start }
          }
        }
      });

      await prisma.mission.deleteMany({
        where: {
          type: 'DAILY',
          expiresAt: { lt: today_start }
        }
      });

      console.log('✅ Daily mission progress reset completed');
    } catch (error) {
      console.error('❌ Error resetting daily progress:', error);
    }
  }
}
