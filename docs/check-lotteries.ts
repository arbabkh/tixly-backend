import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLotteries() {
  console.log('🔍 Checking current lottery setup...\n');
  
  // Check lottery rooms
  const rooms = await prisma.lotteryRoom.findMany();
  console.log('📦 Lottery Rooms:');
  rooms.forEach(room => {
    console.log(`  - ${room.name} (${room.type})`);
  });
  
  // Check recent lottery instances
  const instances = await prisma.lotteryInstance.findMany({
    include: {
      room: true,
    },
    orderBy: {
      drawTime: 'desc'
    },
    take: 20
  });
  
  console.log('\n🎲 Recent Lottery Instances:');
  instances.forEach(instance => {
    console.log(`  - ${instance.room.name} (${instance.room.type}) - ${instance.drawTime.toISOString()} - Status: ${instance.status}`);
  });
  
  // Count instances by type for today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  const bronzeCount = await prisma.lotteryInstance.count({
    where: {
      room: { type: 'bronze' },
      drawTime: {
        gte: today,
        lt: tomorrow
      }
    }
  });
  
  const silverCount = await prisma.lotteryInstance.count({
    where: {
      room: { type: 'silver' },
      drawTime: {
        gte: today,
        lt: tomorrow
      }
    }
  });
  
  const goldCount = await prisma.lotteryInstance.count({
    where: {
      room: { type: 'golden' },
      drawTime: {
        gte: today,
        lt: tomorrow
      }
    }
  });
  
  console.log('\n📊 Today\'s Lottery Counts:');
  console.log(`  - Bronze: ${bronzeCount} (should be 4)`);
  console.log(`  - Silver: ${silverCount} (should be 1)`);
  console.log(`  - Gold: ${goldCount} (should be 1 on Sunday, 0 otherwise)`);
  
  await prisma.$disconnect();
}

checkLotteries().catch(console.error);