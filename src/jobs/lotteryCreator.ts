// jobs/lotteryCreator.ts
import { PrismaClient } from '@prisma/client';
import { addDays, setHours, setMinutes, setSeconds } from 'date-fns';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

export const runLotteryCreator = async () => {
  console.log('🎯 Creating todays lotteries...');
  console.log("Connected DB:", process.env.DATABASE_URL);

  const now = new Date();
  const tomorrow = addDays(now, 1);

  const createInstance = async (roomId: string, drawTime: Date) => {
    console.log(`🔍 Checking if instance exists for room ${roomId} at ${drawTime.toISOString()}`);

    const existing = await prisma.lotteryInstance.findFirst({
      where: {
        roomId,
        drawTime,
      },
    });

    if (!existing) {
      await prisma.lotteryInstance.create({
        data: {
          roomId,
          drawTime,
        },
      });
      console.log(`✅ Created draw for room ${roomId} at ${drawTime.toISOString()}`);
    } else {
      console.log(`ℹ️ Draw already exists for room ${roomId} at ${drawTime.toISOString()}`);
    }
  };

  const rooms = await prisma.lotteryRoom.findMany();
  console.log(`📦 Found ${rooms.length} rooms`);

  for (const room of rooms) {
    console.log(`➡️ Processing room: ${room.name} (${room.type})`);

    const roomType = room.type.toUpperCase();

    if (roomType === 'BRONZE') {
      const hours = [10, 14, 18, 22];
      for (const hour of hours) {
        const drawTime = setSeconds(setMinutes(setHours(tomorrow, hour), 0), 0);
        await createInstance(room.id, drawTime);
      }
    } else if (roomType === 'SILVER') {
      const drawTime = setSeconds(setMinutes(setHours(tomorrow, 20), 0), 0);
      await createInstance(room.id, drawTime);
    } else if (roomType === 'GOLD') {
      if (tomorrow.getDay() === 0) {
        const drawTime = setSeconds(setMinutes(setHours(tomorrow, 21), 0), 0);
        await createInstance(room.id, drawTime);
      } else {
        console.log(`⏭ Skipping gold, not Sunday`);
      }
    } else if (roomType === 'PLATINUM') {
      if (tomorrow.getDate() === 1) {
        const drawTime = setSeconds(setMinutes(setHours(tomorrow, 21), 0), 0);
        await createInstance(room.id, drawTime);
      } else {
        console.log(`⏭ Skipping platinum, not 1st of the month`);
      }
    } else {
      console.log(`⚠️ Unknown room type: ${room.type}`);
    }
  }

  console.log('🎉 Lottery creation finished!');
};