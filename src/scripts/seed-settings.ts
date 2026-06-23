import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const defaultSettings = [
  // Priority 1: Gift Cards & Redemption
  {
    key: 'minTicketsForRedemption',
    value: '100',
    description: 'Minimum tickets required to redeem any gift card'
  },
  
  // Priority 1: Tickets & Rewards
  {
    key: 'ticketsPerAdView',
    value: '1',
    description: 'Number of tickets earned per ad view'
  },
  {
    key: 'maxAdViewsPerDay',
    value: '50',
    description: 'Maximum number of ads a user can watch per day'
  },
  {
    key: 'referralBonusTickets',
    value: '50',
    description: 'Tickets earned for referring a friend'
  },
  {
    key: 'signupBonusTickets',
    value: '10',
    description: 'Welcome bonus tickets for new users'
  },
  
  // Priority 1: System Settings
  {
    key: 'maintenanceMode',
    value: 'false',
    description: 'Enable/disable maintenance mode (blocks user access)'
  },
  {
    key: 'maintenanceMessage',
    value: 'We are currently performing scheduled maintenance. Please check back soon!',
    description: 'Message displayed during maintenance mode'
  },
  
  // Priority 2: Gift Card Limits
  {
    key: 'maxRedemptionsPerDay',
    value: '3',
    description: 'Maximum gift card redemptions per user per day'
  },
  
  // Priority 2: Spin Wheel
  {
    key: 'dailySpinLimit',
    value: '5',
    description: 'Maximum number of spins per user per day'
  },
  
  // Priority 2: Feature Toggles
  {
    key: 'enableGiftCardRedemption',
    value: 'true',
    description: 'Enable/disable gift card redemption feature'
  },
  {
    key: 'registrationEnabled',
    value: 'true',
    description: 'Enable/disable new user registration'
  },
  
  // Priority 2: API & Security
  {
    key: 'apiRateLimitPerMinute',
    value: '100',
    description: 'Maximum API calls per minute per user'
  },
  
  // Additional useful settings
  {
    key: 'withdrawalThreshold',
    value: '100',
    description: 'Minimum balance required for withdrawal'
  },
  {
    key: 'emailNotifications',
    value: 'true',
    description: 'Enable/disable email notifications system-wide'
  }
];

async function seedSettings() {
  console.log('🌱 Seeding default settings...\n');

  try {
    for (const setting of defaultSettings) {
      const { key, value, description } = setting;
      
      const existing = await prisma.setting.findUnique({
        where: { key }
      });

      if (existing) {
        console.log(`⏭️  Skipping "${key}" - already exists with value: ${existing.value}`);
      } else {
        await prisma.setting.create({
          data: { key, value }
        });
        console.log(`✅ Created "${key}" = ${value}`);
      }
    }

    console.log('\n📊 Current settings in database:');
    const allSettings = await prisma.setting.findMany({
      orderBy: { key: 'asc' }
    });

    console.table(allSettings.map(s => ({ 
      key: s.key, 
      value: s.value 
    })));

    console.log('\n✨ Settings seeding complete!');
  } catch (error) {
    console.error('❌ Error seeding settings:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedSettings();
