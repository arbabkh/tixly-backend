import { PrismaClient } from '@prisma/client';
import { MissionsService } from '../src/services/missionsService';

const prisma = new PrismaClient();

async function testMissionsEndpoint() {
  try {
    console.log('🧪 Testing Missions Endpoint...\n');

    // Create a test user
    console.log('1️⃣ Creating test user...');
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

    // Get missions for the user
    console.log('2️⃣ Fetching missions for user...');
    const missions = await MissionsService.getUserMissions(testUser.id);
    console.log('✅ Missions fetched\n');

    // Display results
    console.log('📊 Missions Response:');
    console.log(JSON.stringify(missions, null, 2));

    console.log('\n📈 Summary:');
    console.log(`   Continuous Ad Watching: ${missions.continuous.adWatching.length}`);
    console.log(`   Continuous Room Entry: ${missions.continuous.roomEntry.length}`);
    console.log(`   Daily Missions: ${missions.daily.length}`);

    // Clean up
    console.log('\n🧹 Cleaning up test user...');
    await prisma.user.delete({ where: { id: testUser.id } });
    console.log('✅ Test complete!');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testMissionsEndpoint();

