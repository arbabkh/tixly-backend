import { PrismaClient } from '@prisma/client';
import { runMissionSeeder } from '../src/jobs/missionSeeder';

const prisma = new PrismaClient();

async function checkMissions() {
  try {
    console.log('🔍 Checking missions in database...\n');

    // Check if missions exist
    const missions = await prisma.mission.findMany();
    console.log(`📊 Total missions in database: ${missions.length}`);

    if (missions.length === 0) {
      console.log('\n⚠️ No missions found! Seeding missions...\n');
      await runMissionSeeder();
      
      const newMissions = await prisma.mission.findMany();
      console.log(`✅ Seeded ${newMissions.length} missions\n`);
      
      // Show missions by type
      const byType = newMissions.reduce((acc, m) => {
        acc[m.type] = (acc[m.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      console.log('📋 Missions by type:');
      Object.entries(byType).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
      });
    } else {
      console.log('✅ Missions exist in database\n');
      
      // Show missions by type
      const byType = missions.reduce((acc, m) => {
        acc[m.type] = (acc[m.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      console.log('📋 Missions by type:');
      Object.entries(byType).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
      });
      
      console.log('\n📝 Sample missions:');
      missions.slice(0, 5).forEach(m => {
        console.log(`   - ${m.title} (${m.type})`);
      });
    }

    console.log('\n✅ Check complete!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkMissions();

