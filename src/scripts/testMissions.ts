import { PrismaClient } from '@prisma/client';
import { MissionsService } from '../services/missionsService';
import { runMissionSeeder } from '../jobs/missionSeeder';

const prisma = new PrismaClient();

async function testMissionsSystem() {
  console.log('🧪 Testing Missions System...\n');

  try {
    // 1. Seed missions
    console.log('1️⃣ Seeding missions...');
    await runMissionSeeder();
    console.log('✅ Missions seeded successfully\n');

    // 2. Create a test user
    console.log('2️⃣ Creating test user...');
    const testUser = await prisma.user.create({
      data: {
        email: 'test@missions.com',
        username: 'missiontester',
        password: 'hashedpassword',
        balance: 0,
        xp: 0
      }
    });
    console.log(`✅ Test user created: ${testUser.id}\n`);

    // 3. Initialize user missions
    console.log('3️⃣ Initializing user missions...');
    await MissionsService.initializeContinuousMissions(testUser.id);
    await MissionsService.initializeDailyMissions(testUser.id);
    console.log('✅ User missions initialized\n');

    // 4. Test ad watching progress
    console.log('4️⃣ Testing ad watching missions...');
    for (let i = 1; i <= 5; i++) {
      await MissionsService.updateMissionProgress(testUser.id, 'WATCH_ADS');
      console.log(`📺 Watched ${i} ads`);
    }
    console.log('✅ Ad watching progress tested\n');

    // 5. Test referral mission (rooms no longer used)
    console.log('6️⃣ Testing referral missions...');
    await MissionsService.updateMissionProgress(testUser.id, 'INVITE');
    console.log('👥 Invited 1 friend');
    console.log('✅ Referral progress tested\n');

    // 7. Get user missions and display progress
    console.log('7️⃣ Fetching user missions...');
    const missions = await MissionsService.getUserMissions(testUser.id);
    
    console.log('\n📊 MISSIONS PROGRESS REPORT:');
    console.log('============================');
    
    console.log('\n🔄 CONTINUOUS MISSIONS:');
    console.log('Ad Watching Ladder:');
    missions.continuous.adWatching.forEach(mission => {
      const status = mission.completed ? '✅ COMPLETED' : '⏳ IN PROGRESS';
      const claimed = mission.claimed ? '🎁 CLAIMED' : '💰 UNCLAIMED';
      console.log(`  - ${mission.title}: ${mission.progress}/${mission.target} ${status} ${claimed}`);
      console.log(`    Reward: ${mission.rewardTickets} tickets ${mission.rewardGems > 0 ? `+ ${mission.rewardGems} gems` : ''}`);
    });

    console.log('\nRoom Entry Ladder:');
    missions.continuous.roomEntry.forEach(mission => {
      const status = mission.completed ? '✅ COMPLETED' : '⏳ IN PROGRESS';
      const claimed = mission.claimed ? '🎁 CLAIMED' : '💰 UNCLAIMED';
      console.log(`  - ${mission.title}: ${mission.progress}/${mission.target} ${status} ${claimed}`);
      console.log(`    Reward: ${mission.rewardTickets} tickets ${mission.rewardGems > 0 ? `+ ${mission.rewardGems} gems` : ''}`);
    });

    console.log('\n📅 DAILY MISSIONS:');
    missions.daily.forEach(mission => {
      const status = mission.completed ? '✅ COMPLETED' : '⏳ IN PROGRESS';
      const claimed = mission.claimed ? '🎁 CLAIMED' : '💰 UNCLAIMED';
      console.log(`  - ${mission.title}: ${mission.progress}/${mission.target} ${status} ${claimed}`);
      console.log(`    Reward: ${mission.rewardTickets} tickets ${mission.rewardGems > 0 ? `+ ${mission.rewardGems} gems` : ''}`);
    });

    // 8. Test claiming rewards
    console.log('\n8️⃣ Testing reward claiming...');
    const completedMissions = [
      ...missions.continuous.adWatching.filter(m => m.completed && !m.claimed),
      ...missions.continuous.roomEntry.filter(m => m.completed && !m.claimed),
      ...missions.daily.filter(m => m.completed && !m.claimed)
    ];

    for (const mission of completedMissions) {
      try {
        const reward = await MissionsService.claimMissionReward(testUser.id, mission.id);
        console.log(`🎁 Claimed reward for "${mission.title}": ${reward.rewardTickets} tickets, ${reward.rewardGems} gems`);
      } catch (error) {
        console.log(`❌ Failed to claim reward for "${mission.title}": ${error.message}`);
      }
    }

    // 9. Get updated user balance
    const updatedUser = await prisma.user.findUnique({
      where: { id: testUser.id },
      select: { balance: true, xp: true }
    });

    console.log(`\n💰 Final user balance: ${updatedUser?.balance} gems`);
    console.log(`⭐ Final user XP: ${updatedUser?.xp}`);

    // 10. Get user tickets
    const userTickets = await prisma.ticket.count({
      where: { userId: testUser.id }
    });
    console.log(`🎟️ Total tickets earned: ${userTickets}`);

    console.log('\n✅ Missions system test completed successfully!');

    // Cleanup
    console.log('\n🧹 Cleaning up test data...');
    await prisma.userMissionProgress.deleteMany({
      where: { userId: testUser.id }
    });
    await prisma.userDailyStats.deleteMany({
      where: { userId: testUser.id }
    });
    await prisma.ticket.deleteMany({
      where: { userId: testUser.id }
    });
    await prisma.user.delete({
      where: { id: testUser.id }
    });
    console.log('✅ Test data cleaned up');

  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test if this script is executed directly
if (require.main === module) {
  testMissionsSystem();
}

export { testMissionsSystem };
