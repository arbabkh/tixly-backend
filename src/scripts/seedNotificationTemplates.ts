import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const notificationTemplates = [
  // Lottery Notifications
  {
    name: 'lottery_win',
    type: 'LOTTERY_WIN',
    category: 'lottery',
    title: '🎉 Congratulations {{username}}!',
    body: 'You won {{amount}} gems in the {{roomType}} lottery! Your winnings have been added to your balance.',
    imageUrl: '/static/images/notifications/lottery-win.png',
    priority: 'HIGH',
    sound: 'win_sound.mp3',
    badge: 1
  },
  {
    name: 'lottery_draw_soon',
    type: 'LOTTERY_DRAW',
    category: 'lottery',
    title: '⏰ Lottery Draw Starting Soon!',
    body: 'The {{roomType}} lottery draw starts in {{timeRemaining}}. Make sure you have your tickets ready!',
    imageUrl: '/static/images/notifications/lottery-draw.png',
    priority: 'NORMAL'
  },
  {
    name: 'lottery_draw_complete',
    type: 'LOTTERY_DRAW',
    category: 'lottery',
    title: '🎰 Lottery Draw Complete',
    body: 'The {{roomType}} lottery has ended. Check your results to see if you won!',
    imageUrl: '/static/images/notifications/lottery-complete.png',
    priority: 'NORMAL'
  },

  // Mission Notifications
  {
    name: 'mission_complete',
    type: 'MISSION_COMPLETE',
    category: 'mission',
    title: '✅ Mission Completed!',
    body: 'Great job {{username}}! You completed "{{missionTitle}}" and earned {{reward}}.',
    imageUrl: '/static/images/notifications/mission-complete.png',
    priority: 'NORMAL',
    badge: 1
  },
  {
    name: 'daily_missions_available',
    type: 'MISSION_AVAILABLE',
    category: 'mission',
    title: '🌅 New Daily Missions Available!',
    body: 'Start your day right! {{missionCount}} new daily missions are waiting for you.',
    imageUrl: '/static/images/notifications/daily-missions.png',
    priority: 'NORMAL'
  },
  {
    name: 'weekly_missions_available',
    type: 'MISSION_AVAILABLE',
    category: 'mission',
    title: '📅 Weekly Missions Reset!',
    body: 'New week, new challenges! {{missionCount}} weekly missions are now available with bigger rewards.',
    imageUrl: '/static/images/notifications/weekly-missions.png',
    priority: 'NORMAL'
  },
  {
    name: 'mission_ladder_progress',
    type: 'MISSION_COMPLETE',
    category: 'mission',
    title: '🎯 Ladder Progress!',
    body: 'You\'re on step {{currentStep}} of {{totalSteps}} in the {{ladderType}} ladder. Keep going!',
    imageUrl: '/static/images/notifications/mission-ladder.png',
    priority: 'LOW'
  },

  // Gift Card Notifications
  {
    name: 'gift_card_delivered',
    type: 'GIFT_CARD_DELIVERED',
    category: 'gift_card',
    title: '🎁 Gift Card Ready!',
    body: 'Your {{giftCardName}} is ready! Check your redemption history for the code.',
    imageUrl: '/static/images/notifications/gift-card-delivered.png',
    priority: 'HIGH',
    badge: 1
  },
  {
    name: 'gift_card_redeemed',
    type: 'BALANCE_UPDATE',
    category: 'gift_card',
    title: '💎 Gift Card Redeemed',
    body: 'You successfully redeemed {{giftCardName}} for {{gemsSpent}} gems. Processing your request...',
    imageUrl: '/static/images/notifications/gift-card-redeemed.png',
    priority: 'NORMAL'
  },

  // Balance & Level Notifications
  {
    name: 'balance_update',
    type: 'BALANCE_UPDATE',
    category: 'balance',
    title: '💰 Balance Updated',
    body: 'Your balance has been updated. You now have {{newBalance}} gems.',
    imageUrl: '/static/images/notifications/balance-update.png',
    priority: 'LOW'
  },
  {
    name: 'level_up',
    type: 'LEVEL_UP',
    category: 'level',
    title: '🚀 Level Up!',
    body: 'Congratulations {{username}}! You reached level {{newLevel}} and earned {{bonus}} bonus gems!',
    imageUrl: '/static/images/notifications/level-up.png',
    priority: 'HIGH',
    sound: 'level_up.mp3',
    badge: 1
  },
  {
    name: 'daily_bonus',
    type: 'DAILY_BONUS',
    category: 'bonus',
    title: '🎁 Daily Bonus Available!',
    body: 'Your daily bonus of {{bonusAmount}} gems is ready to collect!',
    imageUrl: '/static/images/notifications/daily-bonus.png',
    priority: 'NORMAL'
  },

  // System Notifications
  {
    name: 'system_announcement',
    type: 'SYSTEM_ANNOUNCEMENT',
    category: 'system',
    title: '📢 {{announcementTitle}}',
    body: '{{announcementBody}}',
    imageUrl: '/static/images/notifications/announcement.png',
    priority: 'NORMAL'
  },
  {
    name: 'maintenance_notice',
    type: 'SYSTEM_ANNOUNCEMENT',
    category: 'system',
    title: '🔧 Maintenance Notice',
    body: 'Tixly will undergo maintenance on {{maintenanceDate}} from {{startTime}} to {{endTime}}. Thank you for your patience!',
    imageUrl: '/static/images/notifications/maintenance.png',
    priority: 'HIGH'
  },

  // Promotional Notifications
  {
    name: 'special_offer',
    type: 'PROMOTIONAL',
    category: 'promotion',
    title: '🔥 Special Offer!',
    body: '{{offerTitle}} - {{offerDescription}}. Limited time only!',
    imageUrl: '/static/images/notifications/special-offer.png',
    priority: 'NORMAL'
  },
  {
    name: 'new_feature',
    type: 'SYSTEM_ANNOUNCEMENT',
    category: 'feature',
    title: '✨ New Feature Available!',
    body: 'Check out the new {{featureName}} feature! {{featureDescription}}',
    imageUrl: '/static/images/notifications/new-feature.png',
    priority: 'NORMAL'
  },

  // Reminder Notifications
  {
    name: 'inactive_reminder',
    type: 'REMINDER',
    category: 'engagement',
    title: '👋 We Miss You!',
    body: 'Hey {{username}}, you haven\'t played in {{daysSinceLastLogin}} days. Come back for your daily bonus!',
    imageUrl: '/static/images/notifications/comeback.png',
    priority: 'LOW'
  },
  {
    name: 'lottery_reminder',
    type: 'REMINDER',
    category: 'lottery',
    title: '🎰 Don\'t Miss Out!',
    body: 'The {{roomType}} lottery ends in {{timeRemaining}}. Get your tickets now!',
    imageUrl: '/static/images/notifications/lottery-reminder.png',
    priority: 'NORMAL'
  }
];

export async function seedNotificationTemplates() {
  console.log('🔔 Starting notification template seeding...');
  
  try {
    let createdCount = 0;
    let updatedCount = 0;
    
    for (const templateData of notificationTemplates) {
      try {
        // Check if template already exists
        const existingTemplate = await prisma.notificationTemplate.findUnique({
          where: { name: templateData.name }
        });
        
        if (existingTemplate) {
          // Update existing template
          await prisma.notificationTemplate.update({
            where: { name: templateData.name },
            data: {
              type: templateData.type as any,
              category: templateData.category,
              title: templateData.title,
              body: templateData.body,
              imageUrl: templateData.imageUrl,
              priority: (templateData.priority as any) || 'NORMAL',
              sound: templateData.sound,
              badge: templateData.badge,
              isActive: true
            }
          });
          updatedCount++;
          console.log(`✅ Updated template: ${templateData.name}`);
        } else {
          // Create new template
          await prisma.notificationTemplate.create({
            data: {
              name: templateData.name,
              type: templateData.type as any,
              category: templateData.category,
              title: templateData.title,
              body: templateData.body,
              imageUrl: templateData.imageUrl,
              priority: (templateData.priority as any) || 'NORMAL',
              sound: templateData.sound,
              badge: templateData.badge,
              isActive: true
            }
          });
          createdCount++;
          console.log(`✅ Created template: ${templateData.name}`);
        }
      } catch (error) {
        console.error(`❌ Error processing template ${templateData.name}:`, error);
      }
    }
    
    console.log(`🎉 Notification template seeding completed!`);
    console.log(`📊 Created: ${createdCount}, Updated: ${updatedCount}`);
    
    return { created: createdCount, updated: updatedCount };
  } catch (error) {
    console.error('❌ Error during notification template seeding:', error);
    throw error;
  }
}

// Run seeder if called directly
if (require.main === module) {
  seedNotificationTemplates()
    .then(() => {
      console.log('✅ Notification template seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Notification template seeding failed:', error);
      process.exit(1);
    });
}
