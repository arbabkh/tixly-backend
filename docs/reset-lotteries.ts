import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function resetAllLotteries() {
  console.log('🧹 Resetting ALL future lottery instances...\n');
  
  try {
    const now = new Date();
    
    // Delete all scheduled lottery instances (future draws)
    const deletedCount = await prisma.lotteryInstance.deleteMany({
      where: {
        status: 'SCHEDULED',
        drawTime: {
          gt: now
        }
      }
    });
    
    console.log(`✅ Deleted ${deletedCount.count} future lottery instances`);
    
    // Show remaining instances (should be only COMPLETED or IN_PROGRESS)
    const remaining = await prisma.lotteryInstance.findMany({
      include: {
        room: true
      },
      orderBy: {
        drawTime: 'desc'
      },
      take: 10
    });
    
    console.log('\n📊 Remaining lottery instances (recent 10):');
    remaining.forEach(instance => {
      console.log(`   - ${instance.room.name} (${instance.room.type}) - ${instance.drawTime.toISOString()} - Status: ${instance.status}`);
    });
    
    console.log('\n🎯 Now run the lottery creator to create fresh instances...');
    console.log('Run: npm run create-lotteries (or restart the server)');
    
  } catch (error) {
    console.error('❌ Error during reset:', error);
  } finally {
    await prisma.$disconnect();
  }
}

resetAllLotteries().catch(console.error);