import { PrismaClient } from '@prisma/client';
import { endOfWeek, startOfWeek } from 'date-fns';

const prisma = new PrismaClient();

export const generateWeeklyMissions = async () => {
  try {
    console.log('📅 Generating weekly missions...');
    
    const today = new Date();
    const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 }); // Sunday

    // Check if this week's missions already exist
    const existingWeeklyMissions = await prisma.mission.findFirst({
      where: {
        type: 'WEEKLY',
        expiresAt: {
          gte: weekStart,
          lte: weekEnd
        }
      }
    });

    if (existingWeeklyMissions) {
      console.log('📅 Weekly missions already exist for this week');
      return;
    }

    // Weekly missions with higher targets and better rewards
    const weeklyMissions = [
      {
        title: `Weekly Ad Marathon - Week of ${weekStart.toDateString()}`,
        description: 'Watch 70 ads this week',
        type: 'WEEKLY' as const,
        action: 'WATCH_ADS' as const,
        target: 70,
        rewardTickets: 75,
        rewardGems: 25,
        expiresAt: weekEnd
      },
      {
        title: `Weekly Room Conqueror - Week of ${weekStart.toDateString()}`,
        description: 'Join 15 bronze rooms this week',
        type: 'WEEKLY' as const,
        action: 'JOIN_ROOM' as const,
        target: 15,
        rewardTickets: 40,
        rewardGems: 15,
        expiresAt: weekEnd
      },
      {
        title: `Weekly Elite Player - Week of ${weekStart.toDateString()}`,
        description: 'Join 5 silver rooms this week',
        type: 'WEEKLY' as const,
        action: 'JOIN_ROOM' as const,
        target: 5,
        rewardTickets: 60,
        rewardGems: 30,
        expiresAt: weekEnd
      },
      {
        title: `Weekly High Roller - Week of ${weekStart.toDateString()}`,
        description: 'Join 2 gold rooms this week',
        type: 'WEEKLY' as const,
        action: 'JOIN_ROOM' as const,
        target: 2,
        rewardTickets: 100,
        rewardGems: 50,
        expiresAt: weekEnd
      },
      {
        title: `Weekly Recruiter - Week of ${weekStart.toDateString()}`,
        description: 'Invite 5 friends this week',
        type: 'WEEKLY' as const,
        action: 'INVITE' as const,
        target: 5,
        rewardTickets: 150,
        rewardGems: 50,
        expiresAt: weekEnd
      }
    ];

    // Create weekly missions
    for (const mission of weeklyMissions) {
      await prisma.mission.create({
        data: mission
      });
    }

    console.log('✅ Weekly missions generated successfully');
    console.log(`📊 Created ${weeklyMissions.length} weekly missions for week ${weekStart.toDateString()} - ${weekEnd.toDateString()}`);
  } catch (error) {
    console.error('❌ Error generating weekly missions:', error);
  }
};

// Run if called directly
if (require.main === module) {
  generateWeeklyMissions()
    .then(() => {
      console.log('✅ Weekly mission generation completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Weekly mission generation failed:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}
