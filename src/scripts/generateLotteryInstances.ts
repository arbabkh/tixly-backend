// File: scripts/generateLotteryInstances.ts
import { PrismaClient } from '@prisma/client';
import { addMinutes, addHours, addDays, startOfToday, isBefore } from 'date-fns';

const prisma = new PrismaClient();

async function generateLotteryInstances() {
  console.log('⏱ Generating lottery instances...');

  const activeRooms = await prisma.lotteryRoom.findMany({
    where: { active: true }
  });

  const now = new Date();
  const todayStart = startOfToday();
  const futureLimit = addDays(todayStart, 7); // Generate up to 7 days ahead

  for (const room of activeRooms) {
    const intervalInMinutes = getIntervalMinutes(room.intervalType);
    if (!intervalInMinutes || room.intervalCount <= 0) continue;

    const totalMinutes = getTotalCycleMinutes(room.intervalType);
    const gap = Math.floor(totalMinutes / room.intervalCount);

    for (let i = 0; i < room.intervalCount * 7; i++) { // 7 cycles worth
      const drawTime = addMinutes(todayStart, i * gap);
      if (isBefore(drawTime, now) || drawTime > futureLimit) continue;

      const exists = await prisma.lotteryInstance.findFirst({
        where: { drawTime, roomId: room.id }
      });

      if (!exists) {
        await prisma.lotteryInstance.create({
          data: {
            roomId: room.id,
            drawTime,
            status: 'SCHEDULED'
          }
        });
        console.log(`➕ Created draw for ${room.name} at ${drawTime.toISOString()}`);
      }
    }
  }

  await prisma.$disconnect();
  console.log('✅ Done generating instances.');
}

function getIntervalMinutes(type: string): number {
  switch (type) {
    case 'daily': return 24 * 60;
    case 'weekly': return 7 * 24 * 60;
    case 'monthly': return 30 * 24 * 60;
    default: return 0;
  }
}

function getTotalCycleMinutes(type: string): number {
  return getIntervalMinutes(type);
}

generateLotteryInstances().catch((err) => {
  console.error(err);
  prisma.$disconnect();
  process.exit(1);
});
