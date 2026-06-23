import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const prisma = new PrismaClient();

async function syncUserStats() {
  console.log('🔄 Starting user stats synchronization...\n');

  try {
    // Get all users with their related data counts
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        totalAdsWatched: true,
        totalTicketsEarned: true,
        _count: {
          select: {
            ads: true,
            tickets: true,
          },
        },
      },
    });

    console.log(`Found ${users.length} users to check\n`);

    let updatedCount = 0;

    for (const user of users) {
      const actualAdsWatched = user._count.ads;
      const actualTicketsEarned = user._count.tickets;
      const storedAdsWatched = user.totalAdsWatched;
      const storedTicketsEarned = user.totalTicketsEarned;

      if (actualAdsWatched !== storedAdsWatched || actualTicketsEarned !== storedTicketsEarned) {
        console.log(`📊 User: ${user.username || user.email}`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Stored Ads: ${storedAdsWatched} → Actual: ${actualAdsWatched}`);
        console.log(`   Stored Tickets: ${storedTicketsEarned} → Actual: ${actualTicketsEarned}`);

        // Update user stats
        await prisma.user.update({
          where: { id: user.id },
          data: {
            totalAdsWatched: actualAdsWatched,
            totalTicketsEarned: actualTicketsEarned,
          },
        });

        console.log(`   ✅ Updated!\n`);
        updatedCount++;
      }
    }

    if (updatedCount === 0) {
      console.log('✨ All user stats are already in sync!');
    } else {
      console.log(`\n✅ Updated ${updatedCount} user(s)!`);
    }
  } catch (error) {
    console.error('❌ Error syncing user stats:', error);
  } finally {
    await prisma.$disconnect();
  }
}

syncUserStats();
