import { PrismaClient } from '@prisma/client';
import { endOfDay } from 'date-fns';

const prisma = new PrismaClient();

export const seedMissions = async () => {
  try {
    console.log('🌱 Seeding missions...');

    // 1. Continuous Missions - Ad Watching Ladder
    const adWatchingMissions = [
      {
        title: 'Ad Explorer I',
        description: 'Watch 3 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 3,
        rewardTickets: 2,
        rewardGems: 0,
        sequenceOrder: 1
      },
      {
        title: 'Ad Explorer II',
        description: 'Watch 5 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 5,
        rewardTickets: 5,
        rewardGems: 0,
        sequenceOrder: 2
      },
      {
        title: 'Ad Explorer III',
        description: 'Watch 10 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 10,
        rewardTickets: 10,
        rewardGems: 0,
        sequenceOrder: 3
      },
      {
        title: 'Ad Explorer IV',
        description: 'Watch 20 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 20,
        rewardTickets: 15,
        rewardGems: 0,
        sequenceOrder: 4
      },
      {
        title: 'Ad Master',
        description: 'Watch 50 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 50,
        rewardTickets: 50,
        rewardGems: 0,
        sequenceOrder: 5
      }, 
      {
        title: 'Ad Guru',
        description: 'Watch 100 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 100,
        rewardTickets: 100,
        rewardGems: 0,
        sequenceOrder: 6
      },
      {
        title: 'Ad Legend',
        description: 'Watch 200 ads',
        type: 'CONTINUOUS' as const,
        action: 'WATCH_ADS' as const,
        target: 200,
        rewardTickets: 200,
        rewardGems: 0,
        sequenceOrder: 7
      }
    ];

    // 2. Continuous Missions - Room Entry Ladder (removed - rooms no longer used)
    const roomEntryMissions = [];

    // Create continuous missions
    for (const mission of [...adWatchingMissions, ...roomEntryMissions]) {
      // Check if mission already exists
      const existingMission = await prisma.mission.findFirst({
        where: {
          title: mission.title,
          type: mission.type,
          action: mission.action
        }
      });

      if (existingMission) {
        // Update existing mission
        await prisma.mission.update({
          where: { id: existingMission.id },
          data: mission
        });
      } else {
        // Create new mission
        await prisma.mission.create({
          data: mission
        });
      }
    }

    console.log('✅ Continuous missions seeded successfully');
  } catch (error) {
    console.error('❌ Error seeding missions:', error);
  }
};

export const generateDailyMissions = async () => {
  try {
    console.log('📅 Generating daily missions...');
    
    const today = new Date();
    const expiresAt = endOfDay(today);

    // Check if today's daily missions already exist
    const existingDailyMissions = await prisma.mission.findFirst({
      where: {
        type: 'DAILY',
        expiresAt: {
          gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
          lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
        }
      }
    });

    if (existingDailyMissions) {
      console.log('📅 Daily missions already exist for today');
      return;
    }

    // 3 fixed daily missions (updated for ticket-based economy)
    const dailyMissions = [
      {
        title: `Daily Ad Watcher - ${today.toDateString()}`,
        description: 'Watch 10 ads to earn bonus tickets',
        type: 'DAILY' as const,
        action: 'WATCH_ADS' as const,
        target: 10,
        rewardTickets: 10,  // Bonus tickets on top of the 10 from watching ads
        rewardGems: 0,
        expiresAt
      },
      {
        title: `Daily Streak Keeper - ${today.toDateString()}`,
        description: 'Reach a 3-day login streak (claim daily reward each day)',
        type: 'DAILY' as const,
        action: 'MAINTAIN_STREAK' as const,
        target: 3,
        rewardTickets: 15,
        rewardGems: 0,
        expiresAt
      },
      {
        title: `Daily Recruiter - ${today.toDateString()}`,
        description: 'Invite 1 friend to earn bonus tickets',
        type: 'DAILY' as const,
        action: 'INVITE' as const,
        target: 1,
        rewardTickets: 50,  // Good incentive for referrals
        rewardGems: 0,
        expiresAt
      }
    ];

    // Create daily missions
    for (const mission of dailyMissions) {
      await prisma.mission.create({
        data: mission
      });
    }

    console.log('✅ Daily missions generated successfully');
  } catch (error) {
    console.error('❌ Error generating daily missions:', error);
  }
};

// Run both seeders
export const runMissionSeeder = async () => {
  await seedMissions();
  await generateDailyMissions();
};
