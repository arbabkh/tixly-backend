import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function resetUserBadges() {
  const userId = '3748ea8c-29d1-465c-86e3-9a70327c7869'; // Your user ID
  
  console.log('🔄 Resetting badge progress for user:', userId);
  
  // Delete all unlocked badges for this user
  const result = await prisma.userBadge.deleteMany({
    where: {
      userId
    }
  });
  
  console.log(`✅ Deleted ${result.count} badge records`);
  console.log('🎯 User can now earn badges from scratch!');
  
  await prisma.$disconnect();
}

resetUserBadges().catch(console.error);
