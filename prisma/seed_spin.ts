import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedSpinRewards() {
  const rewards = [
    { label: "3 Tickets", rewardType: 'TICKET' as const, amount: 3, weight: 40 },
    { label: "3 XP", rewardType: 'XP' as const, amount: 3, weight: 30 },
    { label: "10 Tickets", rewardType: 'TICKET' as const, amount: 10, weight: 15 },
    { label: "30 XP", rewardType: 'XP' as const, amount: 30, weight: 4 },
    { label: "X", rewardType: 'NOTHING' as const, amount: 0, weight: 5 },
    { label: "Jackpot 20 Tickets", rewardType: 'TICKET' as const, amount: 20, weight: 3 },
    { label: "Jackpot 30 Tickets", rewardType: 'TICKET' as const, amount: 30, weight: 2 },
    { label: "Jackpot 50 Tickets", rewardType: 'TICKET' as const, amount: 50, weight: 1 },
    // New Gem Jackpot Rewards - Very Rare!
    { label: "💎 Gem Jackpot 100", rewardType: 'GEMS' as const, amount: 100, weight: 1 },
    { label: "💎 Mega Gem Jackpot 250", rewardType: 'GEMS' as const, amount: 250, weight: 0.5 },
    { label: "💎 SUPER Gem Jackpot 500", rewardType: 'GEMS' as const, amount: 500, weight: 0.2 },
  ];

  for (const reward of rewards) {
    await prisma.spinReward.upsert({
      where: { label: reward.label },
      update: {},
      create: reward,
    });
  }

  console.log('✅ Spin rewards seeded successfully!');
  await prisma.$disconnect();
}

seedSpinRewards().catch((err) => {
  console.error('❌ Failed to seed spin rewards:', err);
  prisma.$disconnect();
  process.exit(1);
});
