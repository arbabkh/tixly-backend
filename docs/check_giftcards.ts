import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const packageId = '81bd6a78-d3f0-46ee-82a0-f3ba1e833ef5';
  
  const giftCards = await prisma.giftCard.findMany({
    where: { packageId },
    select: {
      id: true,
      isUsed: true,
      expiresAt: true,
      encryptedCode: true,
      salt: true,
      iv: true,
      createdBy: true,
      createdAt: true
    }
  });

  console.log('Gift Cards for package:', packageId);
  console.log('Total:', giftCards.length);
  console.log(JSON.stringify(giftCards, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
