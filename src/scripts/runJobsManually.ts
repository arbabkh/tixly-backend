// scripts/runJobsManually.ts - Manual execution of cron jobs for DB repopulation
import { runLotteryCreator } from '../jobs/lotteryCreator';
import { runDrawScheduler } from '../jobs/drawScheduler';
import { seedMissions, generateDailyMissions } from '../jobs/missionSeeder';
import { generateWeeklyMissions } from '../jobs/weeklyMissionSeeder';
import { MissionsService } from '../services/missionsService';
import { seedLotteryRooms } from './seedLotteryRooms';
import { seedNotificationTemplates } from './seedNotificationTemplates';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function runAllJobs() {
  console.log('🚀 Starting manual job execution...');
  
  try {
    // 1. Seed Lottery Rooms (required for lottery creation)
    console.log('\n🏠 Step 1: Seeding lottery rooms...');
    await seedLotteryRooms();
    console.log('✅ Lottery rooms seeded successfully');

    // 2. Seed Continuous Missions (ad watching & room entry ladders)
    console.log('\n🔄 Step 2: Seeding continuous missions...');
    await seedMissions();
    console.log('✅ Continuous missions seeded successfully');

    // 3. Generate Daily Missions
    console.log('\n📋 Step 3: Generating daily missions...');
    await generateDailyMissions();
    console.log('✅ Daily missions generated successfully');

    // 4. Generate Weekly Missions
    console.log('\n📅 Step 4: Generating weekly missions...');
    await generateWeeklyMissions();
    console.log('✅ Weekly missions generated successfully');

    // 5. Reset daily progress (in case there's any existing data)
    console.log('\n🔄 Step 5: Resetting daily progress...');
    await MissionsService.resetDailyProgress();
    console.log('✅ Daily progress reset successfully');

    // 6. Create Daily Lotteries
    console.log('\n🎯 Step 6: Creating daily lotteries...');
    await runLotteryCreator();
    console.log('✅ Daily lotteries created successfully');

    // 7. Seed Notification Templates
    console.log('\n🔔 Step 7: Seeding notification templates...');
    await seedNotificationTemplates();
    console.log('✅ Notification templates seeded successfully');

    // 8. Optional: Run a lottery draw (uncomment if you want some completed lotteries)
    // console.log('\n🎲 Step 8: Running lottery draw...');
    // await runDrawScheduler();
    // console.log('✅ Lottery draw completed successfully');

    console.log('\n🎉 All jobs completed successfully!');
    console.log('\n📊 Summary of what was set up:');
    console.log('- ✅ Lottery rooms (bronze, silver, golden, platinum)');
    console.log('- ✅ Continuous missions (ad watching & room entry ladders)');
    console.log('- ✅ Daily missions (reset every 24h)');
    console.log('- ✅ Weekly missions (reset every Monday)');
    console.log('- ✅ Active lotteries');
    console.log('- ✅ Reset mission progress');
    console.log('- ✅ Gift cards seeded');
    console.log('- ✅ Notification templates seeded');
    
  } catch (error) {
    console.error('❌ Error running jobs:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Individual job functions for selective execution
export async function runLotterySeeding() {
  console.log('📋 Running lottery room seeding...');
  await seedLotteryRooms();
}

export async function runMissionSeeding() {
  console.log('🎯 Running mission seeding...');
  await seedMissions();
  await generateDailyMissions();
  await generateWeeklyMissions();
}

export async function runNotificationSeeding() {
  console.log('🔔 Running notification template seeding...');
  await seedNotificationTemplates();
}

export async function runProgressReset() {
  console.log('🔄 Running progress reset...');
  await MissionsService.resetDailyProgress();
}

export async function runLotteryCreation() {
  console.log('🎰 Running lottery creation...');
  await runLotteryCreator();
}

// Run all jobs if called directly
if (require.main === module) {
  runAllJobs()
    .then(() => {
      console.log('✅ Manual job execution completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Manual job execution failed:', error);
      process.exit(1);
    });
}
