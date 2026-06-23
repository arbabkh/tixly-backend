import { PrismaClient } from '@prisma/client';
import { MissionsService } from '../src/services/missionsService';
import { runMissionSeeder } from '../src/jobs/missionSeeder';

const prisma = new PrismaClient();

async function testMissionProgressBug() {
  try {
    console.log('🧪 Testing Mission Progress Bug Fix...\n');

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

    // 3. Get initial missions
    console.log('3️⃣ Getting initial missions...');
    let missions = await MissionsService.getUserMissions(testUser.id);
    const firstMission = missions.continuous.adWatching[0];
    console.log(`Initial progress: ${firstMission.progress}/${firstMission.target}`);
    console.log(`Initial lifetimeProgress: ${firstMission.lifetimeProgress}\n`);

    // 4. Simulate watching ads
    console.log('4️⃣ Simulating ad watches...');
    for (let i = 1; i <= 3; i++) {
      console.log(`   Watching ad ${i}...`);
      await MissionsService.updateMissionProgress(testUser.id, 'WATCH_ADS');
      
      // Fetch missions after each ad
      missions = await MissionsService.getUserMissions(testUser.id);
      const mission = missions.continuous.adWatching[0];
      console.log(`   ✓ Progress: ${mission.progress}/${mission.target}, lifetimeProgress: ${mission.lifetimeProgress}`);
    }

    console.log('\n5️⃣ Final Results:');
    missions = await MissionsService.getUserMissions(testUser.id);
    const finalMission = missions.continuous.adWatching[0];
    
    console.log(`   Title: ${finalMission.title}`);
    console.log(`   Target: ${finalMission.target}`);
    console.log(`   Progress: ${finalMission.progress}`);
    console.log(`   Lifetime Progress: ${finalMission.lifetimeProgress}`);
    console.log(`   Completed: ${finalMission.completed}`);
    console.log(`   Is In Progress: ${finalMission.isInProgress}`);

    // 6. Verify the fix
    console.log('\n6️⃣ Verification:');
    if (finalMission.progress === 3 && finalMission.lifetimeProgress === 3) {
      console.log('✅ BUG FIXED! Progress is now tracking correctly!');
      console.log('   - Progress incremented from 0 to 3');
      console.log('   - Lifetime progress incremented from 0 to 3');
    } else {
      console.log('❌ BUG STILL EXISTS!');
      console.log(`   Expected: progress=3, lifetimeProgress=3`);
      console.log(`   Got: progress=${finalMission.progress}, lifetimeProgress=${finalMission.lifetimeProgress}`);
    }

    // 7. Clean up
    console.log('\n7️⃣ Cleaning up...');
    await prisma.userMissionProgress.deleteMany({ where: { userId: testUser.id } });
    await prisma.user.delete({ where: { id: testUser.id } });
    console.log('✅ Test complete!');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testMissionProgressBug();

