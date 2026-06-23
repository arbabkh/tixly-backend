import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanupByTime() {
  console.log('🧹 Cleaning up by draw time...');
  
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  const dayAfter = new Date(tomorrow);
  dayAfter.setDate(tomorrow.getDate() + 1);
  
  // Get all instances for tomorrow
  const instances = await prisma.lotteryInstance.findMany({
    where: {
      drawTime: { gte: tomorrow, lt: dayAfter },
      status: 'SCHEDULED'
    },
    include: { room: true },
    orderBy: { createdAt: 'asc' }
  });
  
  console.log(`Found ${instances.length} instances for tomorrow`);
  
  // Group by room and draw hour
  const groups = new Map();
  
  for (const instance of instances) {
    const hour = instance.drawTime.getUTCHours();
    const key = `${instance.room.type}-${hour}`;
    
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key)!.push(instance);
  }
  
  let deleted = 0;
  
  // Keep only the first instance in each group
  for (const [key, groupInstances] of groups) {
    if (groupInstances.length > 1) {
      console.log(`Found ${groupInstances.length} instances for ${key}`);
      
      // Delete all but the first one
      for (let i = 1; i < groupInstances.length; i++) {
        await prisma.lotteryInstance.delete({
          where: { id: groupInstances[i].id }
        });
        deleted++;
      }
    }
  }
  
  console.log(`Deleted ${deleted} duplicate instances`);
  await prisma.$disconnect();
}

cleanupByTime().catch(console.error);