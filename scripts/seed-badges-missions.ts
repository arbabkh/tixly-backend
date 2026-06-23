import { PrismaClient, BadgeCategory, BadgeTier } from '@prisma/client';
import { VINTY_PACKAGE_LADDER } from '../src/config/economics';

const prisma = new PrismaClient();

type BadgeSeed = {
  name: string;
  description: string;
  category: BadgeCategory;
  tier: BadgeTier;
  requirementType: string;
  requirementValue: number;
  ticketReward: number;
  iconUrl: string;
  sortOrder: number;
  isHidden?: boolean;
  specialReward?: string | null;
  logLine: string;
};

/** Avoid upsert — works even if Badge.name unique index is missing or duplicates exist. */
async function seedBadge(seed: BadgeSeed) {
  const { name, logLine, ...data } = seed;

  const matches = await prisma.badge.findMany({ where: { name }, orderBy: { createdAt: 'asc' } });

  if (matches.length > 1) {
    const [keep, ...dupes] = matches;
    for (const dupe of dupes) {
      await prisma.userBadge.deleteMany({ where: { badgeId: dupe.id } });
      await prisma.badge.delete({ where: { id: dupe.id } });
    }
    console.log(`⚠️  Removed ${dupes.length} duplicate badge row(s) for "${name}"`);
  }

  const existing = matches[0];
  if (existing) {
    await prisma.badge.update({ where: { id: existing.id }, data });
  } else {
    await prisma.badge.create({ data: { name, ...data } });
  }

  console.log(`✅ ${logLine}`);
}

const BADGE_SEEDS: BadgeSeed[] = [
  {
    name: 'Ad Explorer',
    description: 'Watch 50 ads total',
    category: 'AD_ENGAGEMENT',
    tier: 'BRONZE',
    requirementType: 'ADS_WATCHED',
    requirementValue: 50,
    ticketReward: 10,
    iconUrl: '/badges/ad-explorer.svg',
    sortOrder: 1,
    logLine: 'Ad Explorer (Bronze) - 50 ads → +10 tickets',
  },
  {
    name: 'Ad Master',
    description: 'Watch 250 ads total',
    category: 'AD_ENGAGEMENT',
    tier: 'SILVER',
    requirementType: 'ADS_WATCHED',
    requirementValue: 250,
    ticketReward: 30,
    iconUrl: '/badges/ad-master.svg',
    sortOrder: 2,
    logLine: 'Ad Master (Silver) - 250 ads → +30 tickets',
  },
  {
    name: 'Ad Legend',
    description: 'Watch 1000 ads total',
    category: 'AD_ENGAGEMENT',
    tier: 'GOLD',
    requirementType: 'ADS_WATCHED',
    requirementValue: 1000,
    ticketReward: 100,
    iconUrl: '/badges/ad-legend.svg',
    sortOrder: 3,
    logLine: 'Ad Legend (Gold) - 1000 ads → +100 tickets',
  },
  {
    name: 'Ticket Collector',
    description: 'Reach 500 tickets earned lifetime',
    category: 'TICKET_COLLECTION',
    tier: 'BRONZE',
    requirementType: 'TICKETS_EARNED',
    requirementValue: 500,
    ticketReward: 15,
    iconUrl: '/badges/ticket-collector.svg',
    sortOrder: 4,
    logLine: 'Ticket Collector (Bronze) - 500 tickets → +15 tickets',
  },
  {
    name: 'Ticket Tycoon',
    description: 'Reach 5000 tickets earned lifetime',
    category: 'TICKET_COLLECTION',
    tier: 'SILVER',
    requirementType: 'TICKETS_EARNED',
    requirementValue: 5000,
    ticketReward: 50,
    iconUrl: '/badges/ticket-tycoon.svg',
    sortOrder: 5,
    logLine: 'Ticket Tycoon (Silver) - 5000 tickets → +50 tickets',
  },
  {
    name: 'Ticket Mogul',
    description: 'Reach 20,000 tickets earned lifetime',
    category: 'TICKET_COLLECTION',
    tier: 'GOLD',
    requirementType: 'TICKETS_EARNED',
    requirementValue: 20000,
    ticketReward: 200,
    iconUrl: '/badges/ticket-mogul.svg',
    sortOrder: 6,
    logLine: 'Ticket Mogul (Gold) - 20,000 tickets → +200 tickets',
  },
  {
    name: 'Consistency Rookie',
    description: '3-day login streak',
    category: 'DAILY_STREAKS',
    tier: 'BRONZE',
    requirementType: 'STREAK_DAYS',
    requirementValue: 3,
    ticketReward: 10,
    iconUrl: '/badges/consistency-rookie.svg',
    sortOrder: 7,
    logLine: 'Consistency Rookie (Bronze) - 3-day streak → +10 tickets',
  },
  {
    name: 'Determined Player',
    description: '7-day login streak',
    category: 'DAILY_STREAKS',
    tier: 'SILVER',
    requirementType: 'STREAK_DAYS',
    requirementValue: 7,
    ticketReward: 25,
    iconUrl: '/badges/determined-player.svg',
    sortOrder: 8,
    logLine: 'Determined Player (Silver) - 7-day streak → +25 tickets',
  },
  {
    name: 'Unstoppable',
    description: '30-day login streak',
    category: 'DAILY_STREAKS',
    tier: 'GOLD',
    requirementType: 'STREAK_DAYS',
    requirementValue: 30,
    ticketReward: 100,
    iconUrl: '/badges/unstoppable.svg',
    sortOrder: 9,
    logLine: 'Unstoppable (Gold) - 30-day streak → +100 tickets',
  },
  {
    name: 'Quick Starter',
    description: 'Complete 5 missions',
    category: 'MISSIONS_CHALLENGES',
    tier: 'BRONZE',
    requirementType: 'MISSIONS_COMPLETED',
    requirementValue: 5,
    ticketReward: 10,
    iconUrl: '/badges/quick-starter.svg',
    sortOrder: 10,
    logLine: 'Quick Starter (Bronze) - 5 missions → +10 tickets',
  },
  {
    name: 'Mission Veteran',
    description: 'Complete 25 missions',
    category: 'MISSIONS_CHALLENGES',
    tier: 'SILVER',
    requirementType: 'MISSIONS_COMPLETED',
    requirementValue: 25,
    ticketReward: 40,
    iconUrl: '/badges/mission-veteran.svg',
    sortOrder: 11,
    logLine: 'Mission Veteran (Silver) - 25 missions → +40 tickets',
  },
  {
    name: 'Mission Machine',
    description: 'Complete 100 missions',
    category: 'MISSIONS_CHALLENGES',
    tier: 'GOLD',
    requirementType: 'MISSIONS_COMPLETED',
    requirementValue: 100,
    ticketReward: 120,
    iconUrl: '/badges/mission-machine.svg',
    sortOrder: 12,
    logLine: 'Mission Machine (Gold) - 100 missions → +120 tickets',
  },
  {
    name: 'Friendly Player',
    description: 'Invite 1 friend (qualified referral)',
    category: 'SOCIAL_REFERRALS',
    tier: 'BRONZE',
    requirementType: 'REFERRALS',
    requirementValue: 1,
    ticketReward: 20,
    iconUrl: '/badges/friendly-player.svg',
    sortOrder: 13,
    logLine: 'Friendly Player (Bronze) - 1 friend → +20 tickets',
  },
  {
    name: 'Influencer',
    description: 'Invite 5 friends (qualified referrals)',
    category: 'SOCIAL_REFERRALS',
    tier: 'SILVER',
    requirementType: 'REFERRALS',
    requirementValue: 5,
    ticketReward: 100,
    iconUrl: '/badges/influencer.svg',
    sortOrder: 14,
    logLine: 'Influencer (Silver) - 5 friends → +100 tickets',
  },
  {
    name: 'Community Hero',
    description: 'Invite 10 friends (qualified referrals)',
    category: 'SOCIAL_REFERRALS',
    tier: 'GOLD',
    requirementType: 'REFERRALS',
    requirementValue: 10,
    ticketReward: 250,
    iconUrl: '/badges/community-hero.svg',
    sortOrder: 15,
    logLine: 'Community Hero (Gold) - 10 friends → +250 tickets',
  },
  {
    name: 'First Redeemer',
    description: 'Redeem your first $3 gift card (cumulative)',
    category: 'GIFT_CARD_MILESTONES',
    tier: 'BRONZE',
    requirementType: 'GIFT_CARD_REDEEMED',
    requirementValue: 3,
    ticketReward: 25,
    iconUrl: '/badges/first-redeemer.svg',
    sortOrder: 16,
    logLine: 'First Redeemer (Bronze) - $3 redeemed → +25 tickets',
  },
  {
    name: 'Reward Hunter',
    description: 'Redeem $25 in gift cards (cumulative)',
    category: 'GIFT_CARD_MILESTONES',
    tier: 'SILVER',
    requirementType: 'GIFT_CARD_REDEEMED',
    requirementValue: 25,
    ticketReward: 75,
    iconUrl: '/badges/reward-hunter.svg',
    sortOrder: 17,
    logLine: 'Reward Hunter (Silver) - $25 redeemed → +75 tickets',
  },
  {
    name: 'Vinty VIP',
    description: 'Redeem $100 in gift cards (cumulative)',
    category: 'GIFT_CARD_MILESTONES',
    tier: 'GOLD',
    requirementType: 'GIFT_CARD_REDEEMED',
    requirementValue: 100,
    ticketReward: 200,
    iconUrl: '/badges/vinty-vip.svg',
    sortOrder: 18,
    logLine: 'Vinty VIP (Gold) - $100 redeemed → +200 tickets',
  },
  {
    name: 'Early Bird',
    description: 'Use app before 9 AM (3 days)',
    category: 'HIDDEN_SURPRISE',
    tier: 'SECRET',
    requirementType: 'LOGIN_BEFORE_HOUR_DAYS',
    requirementValue: 9,
    ticketReward: 15,
    iconUrl: '/badges/early-bird.svg',
    sortOrder: 19,
    isHidden: true,
    logLine: 'Early Bird (Secret) - Before 9 AM (3 days) → +15 tickets',
  },
  {
    name: 'Night Owl',
    description: 'Use app after 10 PM (3 days)',
    category: 'HIDDEN_SURPRISE',
    tier: 'SECRET',
    requirementType: 'LOGIN_AFTER_HOUR_DAYS',
    requirementValue: 22,
    ticketReward: 15,
    iconUrl: '/badges/night-owl.svg',
    sortOrder: 20,
    isHidden: true,
    logLine: 'Night Owl (Secret) - After 10 PM (3 days) → +15 tickets',
  },
  {
    name: 'Loyal Since Beta',
    description: 'Joined before 2025',
    category: 'HIDDEN_SURPRISE',
    tier: 'COSMETIC',
    requirementType: 'JOINED_BEFORE_YEAR',
    requirementValue: 2025,
    ticketReward: 0,
    specialReward: 'Special Profile Frame',
    iconUrl: '/badges/loyal-since-beta.svg',
    sortOrder: 21,
    isHidden: true,
    logLine: 'Loyal Since Beta (Cosmetic) - Joined before 2025 → Special Frame',
  },
];

async function ensureBadgeNameIndex() {
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "Badge_name_key" ON "Badge"("name");
  `);
}

async function main() {
  console.log('🎯 Starting Badge & Mission System Seed...\n');

  await ensureBadgeNameIndex();

  console.log('🏅 Creating / updating badges...\n');

  for (const seed of BADGE_SEEDS) {
    await seedBadge(seed);
  }

  console.log('\n💳 Syncing package ticket requirements...\n');

  for (const tier of VINTY_PACKAGE_LADDER) {
    const updated = await prisma.package.updateMany({
      where: { packageName: tier.packageName },
      data: { minTickets: tier.minTickets, value: tier.valueUsd },
    });
    if (updated.count > 0) {
      console.log(`✅ ${tier.packageName} → ${tier.minTickets} tickets`);
    } else {
      console.log(`⚠️  ${tier.packageName} not found — run scripts/seed-packages.ts first`);
    }
  }

  console.log('\n─────────────────────────────────────────');
  console.log(`✅ Seeded ${BADGE_SEEDS.length} badges`);
  console.log('✅ Package ticket thresholds synced');
  console.log('🎉 Badge system seed completed successfully!\n');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding badge system:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
