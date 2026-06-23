// scripts/seedLotteryRooms.ts - Seed lottery rooms for the system
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const roomConfigurations = [
  {
    name: 'Bronze Room',
    intervalType: 'daily',
    intervalCount: 4, // 4 times per day (28 draws per week)
    payoutAmount: 100, // Up to 100 gems
    minTickets: 1, // 1 ticket per entry
    maxParticipants: 100, // High volume, easy access
    type: 'bronze',
    iconUrl: null,
    joinCooldown: null,
    active: true,
    themeColor: '#CD7F32' // Bronze color
  },
  {
    name: 'Silver Room',
    intervalType: 'daily',
    intervalCount: 1, // 1 time per day (7 draws per week)
    payoutAmount: 200, // Up to 200 gems
    minTickets: 5, // 5 tickets per entry
    maxParticipants: 40, // Mid-level capacity
    type: 'silver',
    iconUrl: null,
    joinCooldown: null,
    active: true,
    themeColor: '#C0C0C0' // Silver color
  },
  {
    name: 'Gold Room',
    intervalType: 'weekly',
    intervalCount: 2, // 2 times per week (Wed & Sun)
    payoutAmount: 600, // Up to 600 gems
    minTickets: 20, // 20 tickets per entry
    maxParticipants: 30, // Lower capacity for exclusivity
    type: 'golden',
    iconUrl: null,
    joinCooldown: null,
    active: true,
    themeColor: '#FFD700' // Gold color
  },
  {
    name: 'Platinum Room',
    intervalType: 'monthly',
    intervalCount: 1, // 1 time per month (1st of month)
    payoutAmount: 1000, // Fixed 1000 gems
    minTickets: 50, // 50 tickets per entry
    maxParticipants: 20, // Most exclusive
    type: 'platinum',
    iconUrl: null,
    joinCooldown: null,
    active: true,
    themeColor: '#E5E4E2' // Platinum color
  }
];

export async function seedLotteryRooms() {
  console.log('🏠 Seeding lottery rooms...');
  
  try {
    // Check if rooms already exist
    const existingRooms = await prisma.lotteryRoom.findMany();
    
    if (existingRooms.length > 0) {
      console.log(`ℹ️ Found ${existingRooms.length} existing rooms. Checking if all required rooms exist...`);
      
      // Check if we have all the required room types
      const existingTypes = existingRooms.map(room => room.type);
      const requiredTypes = roomConfigurations.map(config => config.type);
      const missingTypes = requiredTypes.filter(type => !existingTypes.includes(type));
      
      if (missingTypes.length === 0) {
        console.log('✅ All required room types already exist. Skipping room creation.');
        console.log('📊 Existing rooms:');
        existingRooms.forEach(room => {
          console.log(`   ${room.name} (${room.type}) - ${room.minTickets} tickets → ${room.payoutAmount} gems`);
        });
        return;
      } else {
        console.log(`ℹ️ Missing room types: ${missingTypes.join(', ')}`);
      }
    }

    // Create only missing room configurations
    for (const roomConfig of roomConfigurations) {
      // Check if this specific room type already exists
      const existingRoom = await prisma.lotteryRoom.findFirst({
        where: { type: roomConfig.type }
      });
      
      if (existingRoom) {
        console.log(`ℹ️ Room type '${roomConfig.type}' already exists, skipping...`);
        continue;
      }
      
      const room = await prisma.lotteryRoom.create({
        data: roomConfig
      });
      console.log(`✅ Created ${room.name} (${room.type})`);
      console.log(`   💰 Cost: ${room.minTickets} ticket(s) | 👥 Max: ${room.maxParticipants} | 🎁 Prize: ${room.payoutAmount} gems`);
      console.log(`   ⏰ Frequency: ${room.intervalCount}x per ${room.intervalType}`);
    }

    console.log('\n🎉 Lottery room seeding completed!');
    console.log('📊 Room Summary:');
    console.log('   🥉 Bronze: 1 ticket → up to 100 gems (4x daily)');
    console.log('   🥈 Silver: 5 tickets → up to 200 gems (1x daily)');
    console.log('   🥇 Gold: 20 tickets → up to 600 gems (2x weekly)');
    console.log('   💎 Platinum: 50 tickets → 1000 gems fixed (1x monthly)');
    
  } catch (error) {
    console.error('❌ Error seeding lottery rooms:', error);
    throw error;
  }
}

// Run if called directly
if (require.main === module) {
  seedLotteryRooms()
    .then(() => {
      console.log('✅ Room seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Room seeding failed:', error);
      process.exit(1);
    })
    .finally(() => {
      prisma.$disconnect();
    });
}
