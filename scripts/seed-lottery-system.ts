import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🎯 Starting lottery system seed...');

  // Clear existing data
  console.log('🧹 Cleaning up existing data...');
  await prisma.lotteryRoom.deleteMany({});
  console.log('✅ Cleanup complete');

  // Create Lottery Rooms based on actual schema
  console.log('\n🎰 Creating Lottery Rooms...');
  
  const bronzeRoom = await prisma.lotteryRoom.create({
    data: {
      name: 'Bronze',
      type: 'BRONZE',
      intervalType: 'HOURS', // 4x Daily = every 6 hours
      intervalCount: 6,
      minTickets: 10,
      maxParticipants: 500,
      payoutAmount: 5000, // Total gem pool
      active: true,
      themeColor: '#CD7F32', // Bronze color
      iconUrl: '/icons/bronze.svg',
      joinCooldown: 60, // 1 hour cooldown
    },
  });
  console.log('✅ Bronze Room created:', bronzeRoom.name);

  const silverRoom = await prisma.lotteryRoom.create({
    data: {
      name: 'Silver',
      type: 'SILVER',
      intervalType: 'HOURS', // 1x Daily = every 24 hours
      intervalCount: 24,
      minTickets: 25,
      maxParticipants: 1000,
      payoutAmount: 15000, // Total gem pool
      active: true,
      themeColor: '#C0C0C0', // Silver color
      iconUrl: '/icons/silver.svg',
      joinCooldown: 120, // 2 hours cooldown
    },
  });
  console.log('✅ Silver Room created:', silverRoom.name);

  const goldRoom = await prisma.lotteryRoom.create({
    data: {
      name: 'Gold',
      type: 'GOLD',
      intervalType: 'DAYS', // 1x Weekly = every 7 days
      intervalCount: 7,
      minTickets: 100,
      maxParticipants: 3000,
      payoutAmount: 100000, // Total gem pool
      active: true,
      themeColor: '#FFD700', // Gold color
      iconUrl: '/icons/gold.svg',
      joinCooldown: 300, // 5 hours cooldown
    },
  });
  console.log('✅ Gold Room created:', goldRoom.name);

  const platinumRoom = await prisma.lotteryRoom.create({
    data: {
      name: 'Platinum',
      type: 'PLATINUM',
      intervalType: 'DAYS', // 1x Monthly = every 30 days
      intervalCount: 30,
      minTickets: 500,
      maxParticipants: 5000,
      payoutAmount: 350000, // Variable - 70% of ad revenue
      active: true,
      themeColor: '#E5E4E2', // Platinum color
      iconUrl: '/icons/platinum.svg',
      joinCooldown: 720, // 12 hours cooldown
    },
  });
  console.log('✅ Platinum Room created:', platinumRoom.name);

  // Create Gift Cards for each tier
  console.log('\n💎 Creating Gift Card Tiers...');

  const tier1 = await prisma.giftCard.create({
    data: {
      name: 'Amazon Gift Card $5',
      description: 'Easy early win to build trust - perfect for new users',
      provider: 'Amazon',
      country: 'US',
      currency: 'USD',
      value: 5,
      category: 'FIVE_DOLLAR',
      minGems: 2000,
      isActive: true,
      imageUrl: '/images/gift-cards/amazon-5.png',
    },
  });
  console.log('✅ Tier 1 created: $5 Amazon Gift Card (2,000 gems)');

  const tier2 = await prisma.giftCard.create({
    data: {
      name: 'Amazon Gift Card $10',
      description: 'Encourages continuous activity - ~2 weeks effort',
      provider: 'Amazon',
      country: 'US',
      currency: 'USD',
      value: 10,
      category: 'TEN_DOLLAR',
      minGems: 3800,
      isActive: true,
      imageUrl: '/images/gift-cards/amazon-10.png',
    },
  });
  console.log('✅ Tier 2 created: $10 Amazon Gift Card (3,800 gems)');

  const tier3 = await prisma.giftCard.create({
    data: {
      name: 'Amazon Gift Card $20',
      description: 'Target for loyal users - ~3-4 weeks effort',
      provider: 'Amazon',
      country: 'US',
      currency: 'USD',
      value: 20,
      category: 'TWENTY_DOLLAR',
      minGems: 8500,
      isActive: true,
      imageUrl: '/images/gift-cards/amazon-20.png',
    },
  });
  console.log('✅ Tier 3 created: $20 Amazon Gift Card (8,500 gems)');

  const tier4 = await prisma.giftCard.create({
    data: {
      name: 'Amazon Gift Card $50',
      description: 'Mid-to-long-term engagement - ~6-8 weeks effort',
      provider: 'Amazon',
      country: 'US',
      currency: 'USD',
      value: 50,
      category: 'FIFTY_DOLLAR',
      minGems: 16000,
      isActive: true,
      imageUrl: '/images/gift-cards/amazon-50.png',
    },
  });
  console.log('✅ Tier 4 created: $50 Amazon Gift Card (16,000 gems)');

  const tier5 = await prisma.giftCard.create({
    data: {
      name: 'Amazon Gift Card $100',
      description: 'Prestige milestone with "Top User" badge - ~2-3 months effort',
      provider: 'Amazon',
      country: 'US',
      currency: 'USD',
      value: 100,
      category: 'HUNDRED_DOLLAR',
      minGems: 30000,
      isActive: true,
      imageUrl: '/images/gift-cards/amazon-100.png',
    },
  });
  console.log('✅ Tier 5 created: $100 Amazon Gift Card (30,000 gems)');

  console.log('\n📊 Summary:');
  console.log('─────────────────────────────────────────');
  console.log(`✅ Lottery Rooms Created: 4`);
  console.log(`   🥉 Bronze (every 6 hours, 10 tickets, 5,000 gems pool)`);
  console.log(`   🥈 Silver (every 24 hours, 25 tickets, 15,000 gems pool)`);
  console.log(`   🥇 Gold (every 7 days, 100 tickets, 100,000 gems pool)`);
  console.log(`   💎 Platinum (every 30 days, 500 tickets, 350,000 gems pool)`);
  console.log(`\n✅ Gift Card Tiers Created: 5`);
  console.log(`   • Tier 1: $5 (2,000 gems) - ~1 week`);
  console.log(`   • Tier 2: $10 (3,800 gems) - ~2 weeks`);
  console.log(`   • Tier 3: $20 (8,500 gems) - ~3-4 weeks`);
  console.log(`   • Tier 4: $50 (16,000 gems) - ~6-8 weeks`);
  console.log(`   • Tier 5: $100 (30,000 gems) - ~2-3 months`);
  console.log('─────────────────────────────────────────');
  console.log('🎉 Lottery system seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding lottery system:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
