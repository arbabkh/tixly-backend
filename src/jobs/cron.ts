// jobs/cron.ts - Tixly Backend Cron Scheduler
// Updated: October 21, 2025 - Enhanced mission system with proper initialization
import cron from 'node-cron';
import { generateDailyMissions, seedMissions } from './missionSeeder';
import { MissionsService } from '../services/missionsService';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

export const startCronJobs = () => {
  console.log('🚀 Starting Tixly Backend Cron Jobs...');

  // ===== MISSIONS SYSTEM =====

  // Daily Mission Reset & Generation - Every day at 00:00 UTC
  cron.schedule('0 0 * * *', async () => {
    console.log('🌅 [00:00 UTC] Daily Mission Reset & Generation');
    try {
      // Step 1: Reset daily progress for all users
      console.log('  📊 Resetting daily progress for all users...');
      await MissionsService.resetDailyProgress();

      // Step 2: Generate new daily missions
      console.log('  📅 Generating new daily missions...');
      await generateDailyMissions();

      // Step 3: Initialize daily missions for all active users
      console.log('  👥 Initializing daily missions for all users...');
      const allUsers = await prisma.user.findMany({
        where: { isBanned: false }
      });

      let initializedCount = 0;
      for (const user of allUsers) {
        try {
          await MissionsService.initializeDailyMissions(user.id);
          initializedCount++;
        } catch (error) {
          console.error(`  ⚠️ Error initializing missions for user ${user.id}:`, error);
        }
      }

      console.log(`✅ Daily missions reset and generated successfully (${initializedCount} users initialized)`);
    } catch (error) {
      console.error('❌ Error in daily mission reset:', error);
    }
  }, {
    timezone: 'UTC'
  });

  // ===== MAINTENANCE JOBS =====

  // Weekly Cleanup - Every Sunday at 01:00 UTC
  cron.schedule('0 1 * * 0', async () => {
    console.log('🧹 [01:00 UTC Sunday] Weekly Maintenance');
    try {
      // Clean up expired missions older than 7 days
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const deletedCount = await prisma.mission.deleteMany({
        where: {
          type: 'DAILY',
          expiresAt: { lt: sevenDaysAgo }
        }
      });

      console.log(`✅ Weekly maintenance completed - Deleted ${deletedCount.count} expired missions`);
    } catch (error) {
      console.error('❌ Error in weekly maintenance:', error);
    }
  }, {
    timezone: 'UTC'
  });

  // Health Check - Every hour
  cron.schedule('0 * * * *', () => {
    console.log(`💓 [${new Date().toISOString()}] System Health Check - All cron jobs running`);
  }, {
    timezone: 'UTC'
  });

  console.log('✅ All cron jobs scheduled successfully!');
  console.log('📅 Schedule Summary:');
  console.log('   🌅 00:00 UTC - Daily Mission Reset & Generation + User Initialization');
  console.log('   🧹 01:00 UTC (Sunday) - Weekly Maintenance (cleanup expired missions)');
  console.log('   💓 Every hour - Health Check');
  console.log('\n💡 Mission system: Continuous + Daily missions with proper user initialization');
};

// Manual execution function for testing
export const runAllJobsManually = async () => {
  console.log("🔧 Running all jobs manually for testing...");

  try {
    console.log("1️⃣ Resetting daily missions...");
    await MissionsService.resetDailyProgress();

    console.log("2️⃣ Generating daily missions...");
    await generateDailyMissions();

    console.log("3️⃣ Initializing daily missions for all users...");
    const allUsers = await prisma.user.findMany({
      where: { isBanned: false }
    });

    let initializedCount = 0;
    for (const user of allUsers) {
      try {
        await MissionsService.initializeDailyMissions(user.id);
        initializedCount++;
      } catch (error) {
        console.error(`  ⚠️ Error initializing missions for user ${user.id}:`, error);
      }
    }

    console.log(`✅ All jobs completed successfully! (${initializedCount} users initialized)`);
  } catch (error) {
    console.error("❌ Error running jobs manually:", error);
  }
};

// Initialize missions for all users (useful for first-time setup)
export const initializeMissionsForAllUsers = async () => {
  console.log("🚀 Initializing missions for all users...");

  try {
    // First, seed continuous missions if they don't exist
    console.log("1️⃣ Seeding continuous missions...");
    await seedMissions();

    // Then initialize for all users
    console.log("2️⃣ Initializing continuous missions for all users...");
    const allUsers = await prisma.user.findMany({
      where: { isBanned: false }
    });

    let continuousCount = 0;
    for (const user of allUsers) {
      try {
        await MissionsService.initializeContinuousMissions(user.id);
        continuousCount++;
      } catch (error) {
        console.error(`  ⚠️ Error initializing continuous missions for user ${user.id}:`, error);
      }
    }

    // Generate and initialize daily missions
    console.log("3️⃣ Generating and initializing daily missions...");
    await generateDailyMissions();

    let dailyCount = 0;
    for (const user of allUsers) {
      try {
        await MissionsService.initializeDailyMissions(user.id);
        dailyCount++;
      } catch (error) {
        console.error(`  ⚠️ Error initializing daily missions for user ${user.id}:`, error);
      }
    }

    console.log(`✅ Mission initialization complete!`);
    console.log(`   ✓ ${continuousCount} users initialized with continuous missions`);
    console.log(`   ✓ ${dailyCount} users initialized with daily missions`);
  } catch (error) {
    console.error("❌ Error initializing missions:", error);
  }
};

// Start cron jobs if this file is run directly
if (require.main === module) {
  startCronJobs();
}