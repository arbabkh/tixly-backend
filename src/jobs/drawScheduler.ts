import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

const prizeTables: Record<string, { probability: number; prize: number }[]> = {
  bronze: [
    { probability: 0.5, prize: 10 },
    { probability: 0.3, prize: 20 },
    { probability: 0.15, prize: 50 },
    { probability: 0.05, prize: 100 },
  ],
  silver: [
    { probability: 0.58, prize: 10 },
    { probability: 0.25, prize: 20 },
    { probability: 0.08, prize: 50 },
    { probability: 0.06, prize: 100 },
    { probability: 0.03, prize: 200 },
  ],
  golden: [
    { probability: 0.55, prize: 20 },
    { probability: 0.2, prize: 100 },
    { probability: 0.12, prize: 200 },
    { probability: 0.09, prize: 400 },
    { probability: 0.04, prize: 600 },
  ],
  platinum: [
    { probability: 1.0, prize: 1000 }, // Fixed high prize
  ],
};

function getRandomPrize(roomType: string): number {
  const table = prizeTables[roomType] || prizeTables['bronze'];
  const rand = Math.random();
  let cumulative = 0;
  for (const tier of table) {
    cumulative += tier.probability;
    if (rand <= cumulative) return tier.prize;
  }
  return table[0].prize; // fallback minimum prize
}

export const runDrawScheduler = async () => {
  console.log('🔁 Running draw scheduler...');

  try {
    const now = new Date();

    const instances = await prisma.lotteryInstance.findMany({
      where: {
        status: 'SCHEDULED',
        drawTime: { lte: now },
      },
      include: {
        room: true,
        entries: true,
        winners: true,
      },
    });

    if (instances.length === 0) {
      console.log('✅ No scheduled draws at this moment');
      return;
    }

    for (const instance of instances) {
      if (instance.entries.length === 0) {
        console.log(`⚠️ No entries for instance ${instance.id}. Marking as CANCELLED.`);
        await prisma.lotteryInstance.update({
          where: { id: instance.id },
          data: { status: 'CANCELLED' },
        });
        continue;
      }

      console.log(`🎰 Drawing rewards for instance ${instance.id} (${instance.room.type})...`);

      for (const entry of instance.entries) {
        const prize = getRandomPrize(instance.room.type);

        await prisma.lotteryWinner.create({
          data: {
            userId: entry.userId,
            instanceId: instance.id,
            prize,
          },
        });

        await prisma.user.update({
          where: { id: entry.userId },
          data: {
            balance: { increment: prize },
            xp: { increment: Math.floor(prize / 5) },
          },
        });

        console.log(`🎉 User ${entry.userId} won ${prize} gems.`);
      }

      await prisma.lotteryInstance.update({
        where: { id: instance.id },
        data: { status: 'COMPLETED' },
      });

      console.log(`✅ Instance ${instance.id} draw completed.`);
    }
  } catch (err) {
    console.error('❌ Error during draw scheduling:', err);
  }
};