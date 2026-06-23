import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupDuplicateLotteries() {
  console.log('🧹 Starting cleanup of duplicate lottery instances...\n');
  
  try {
    // Get all scheduled lottery instances
    const scheduledInstances = await prisma.lotteryInstance.findMany({
      where: {
        status: 'SCHEDULED'
      },
      include: {
        room: true
      },
      orderBy: {
        createdAt: 'asc' // Keep the oldest ones
      }
    });
    
    console.log(`📊 Found ${scheduledInstances.length} scheduled lottery instances`);
    
    // Group by room type and draw time
    const groupedInstances = new Map();
    
    for (const instance of scheduledInstances) {
      const key = `${instance.roomId}-${instance.drawTime.toISOString()}`;
      
      if (!groupedInstances.has(key)) {
        groupedInstances.set(key, []);
      }
      groupedInstances.get(key).push(instance);
    }
    
    let duplicatesRemoved = 0;
    
    // Remove duplicates (keep the first one, remove the rest)
    for (const [key, instances] of groupedInstances) {
      if (instances.length > 1) {
        console.log(`🔍 Found ${instances.length} duplicates for ${instances[0].room.name} at ${instances[0].drawTime.toISOString()}`);
        
        // Keep the first one, delete the rest
        const toDelete = instances.slice(1);
        
        for (const duplicate of toDelete) {
          await prisma.lotteryInstance.delete({
            where: { id: duplicate.id }
          });
          duplicatesRemoved++;
        }
        
        console.log(`   ✅ Removed ${toDelete.length} duplicates`);
      }
    }
    
    console.log(`\n🎉 Cleanup completed! Removed ${duplicatesRemoved} duplicate lottery instances`);
    
    // Show final counts
    const finalCounts = await getFinalCounts();
    console.log('\n📊 Final lottery counts:');
    console.log(`   - Bronze: ${finalCounts.bronze}`);
    console.log(`   - Silver: ${finalCounts.silver}`);
    console.log(`   - Gold: ${finalCounts.gold}`);
    console.log(`   - Platinum: ${finalCounts.platinum}`);
    
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
  } finally {
    await prisma.$disconnect();
  }
}

async function getFinalCounts() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  const [bronze, silver, gold, platinum] = await Promise.all([
    prisma.lotteryInstance.count({
      where: { room: { type: 'bronze' }, status: 'SCHEDULED' }
    }),
    prisma.lotteryInstance.count({
      where: { room: { type: 'silver' }, status: 'SCHEDULED' }
    }),
    prisma.lotteryInstance.count({
      where: { room: { type: 'golden' }, status: 'SCHEDULED' }
    }),
    prisma.lotteryInstance.count({
      where: { room: { type: 'platinum' }, status: 'SCHEDULED' }
    })
  ]);
  
  return { bronze, silver, gold, platinum };
}

cleanupDuplicateLotteries().catch(console.error);