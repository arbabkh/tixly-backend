import { PrismaClient } from '@prisma/client';
import { MissionsService } from '../src/services/missionsService';
import { runMissionSeeder } from '../src/jobs/missionSeeder';

const prisma = new PrismaClient();

async function testBothBugsFixes() {
  try {
    console.log('🧪 Testing Both Bug Fixes...\n');

    // 1. Seed missions
    console.log('1️⃣ Seeding missions...');
    await runMissionSeeder();
    console.log('✅ Missions seeded\n');

    // 2. Create test user
    console.log('2️⃣ Creating test user...');
    const testUser = await prisma.user.create({
      data: {
        email: `test-${Date.now()}@missions.com`,
        username: `testuser-${Date.now()}`,
        password: 'hashedpassword',
        balance: 0,
        xp: 0
      }
    });
    console.log(`✅ Created user: ${testUser.id}\n`);

    // 3. Get missions (should initialize them)
    console.log('3️⃣ Fetching missions (should auto-initialize)...');
    let missions = await MissionsService.getUserMissions(testUser.id);
    console.log('✅ Missions fetched\n');

    // 4. Check BUG #1: Continuous missions should not be empty
    console.log('🐛 BUG #1 CHECK: Continuous missions should exist');
    if (missions.continuous.adWatching.length > 0) {
      console.log(`✅ FIXED! Found ${missions.continuous.adWatching.length} continuous missions`);
    } else {
      console.log(`❌ BUG STILL EXISTS! No continuous missions found`);
    }

    // 5. Check BUG #2: Progress should update when watching ads
    console.log('\n🐛 BUG #2 CHECK: Progress should update when watching ads');
    const firstMission = missions.continuous.adWatching[0];
    console.log(`   Before: progress=${firstMission.progress}/${firstMission.target}`);

    // Simulate watching an ad
    await MissionsService.updateMissionProgress(testUser.id, 'WATCH_ADS');

    // Fetch missions again
    missions = await MissionsService.getUserMissions(testUser.id);
    const updatedMission = missions.continuous.adWatching[0];
    console.log(`   After:  progress=${updatedMission.progress}/${updatedMission.target}`);

    if (updatedMission.progress > 0) {
      console.log(`✅ FIXED! Progress updated from 0 to ${updatedMission.progress}`);
    } else {
      console.log(`❌ BUG STILL EXISTS! Progress is still 0`);
    }

    // 6. Check daily missions
    console.log('\n📊 Daily Missions Status:');
    console.log(`   Found: ${missions.daily.length} daily missions`);
    if (missions.daily.length > 0) {
      const dailyMission = missions.daily[0];
      console.log(`   First: ${dailyMission.title}`);
      console.log(`   Progress: ${dailyMission.progress}/${dailyMission.target}`);
    }

    // 7. Summary
    console.log('\n✅ SUMMARY:');
    console.log(`   Continuous missions: ${missions.continuous.adWatching.length} (should be > 0)`);
    console.log(`   Daily missions: ${missions.daily.length} (should be > 0)`);
    console.log(`   First mission progress: ${updatedMission.progress} (should be > 0)`);

    const allFixed = 
      missions.continuous.adWatching.length > 0 &&
      missions.daily.length > 0 &&
      updatedMission.progress > 0;

    if (allFixed) {
      console.log('\n🎉 ALL BUGS FIXED! ✅');
    } else {
      console.log('\n❌ Some bugs still exist');
    }

    // 8. Clean up
    console.log('\n🧹 Cleaning up...');
    await prisma.userMissionProgress.deleteMany({ where: { userId: testUser.id } });
    await prisma.userDailyStats.deleteMany({ where: { userId: testUser.id } });
    await prisma.user.delete({ where: { id: testUser.id } });
    console.log('✅ Test complete!');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testBothBugsFixes();

