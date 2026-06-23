import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const indexes = [
  {
    name: 'idx_ticket_user_redemption',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_ticket_user_redemption" ON "Ticket"("userId", "usedForRedemption")',
    description: 'Ticket counting by user'
  },
  {
    name: 'idx_adview_user',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_adview_user" ON "AdView"("userId")',
    description: 'Ad view counting by user'
  },
  {
    name: 'idx_user_created_desc',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_user_created_desc" ON "User"("createdAt" DESC)',
    description: 'User ordering by creation date'
  },
  {
    name: 'idx_user_status',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_user_status" ON "User"("isBanned", "isVerified")',
    description: 'User filtering by status'
  },
  {
    name: 'idx_user_last_login',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_user_last_login" ON "User"("lastLoginAt" DESC)',
    description: 'Last login ordering'
  },
  {
    name: 'idx_package_active',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_package_active" ON "Package"("isActive")',
    description: 'Package active filtering'
  },
  {
    name: 'idx_giftcard_package',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_giftcard_package" ON "GiftCard"("packageId", "status")',
    description: 'Gift card lookups'
  },
  {
    name: 'idx_claimed_package_user',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_claimed_package_user" ON "ClaimedPackage"("userId", "claimedAt" DESC)',
    description: 'Claimed packages by user'
  },
  {
    name: 'idx_redeemed_giftcard_user',
    sql: 'CREATE INDEX IF NOT EXISTS "idx_redeemed_giftcard_user" ON "RedeemedGiftCard"("userId", "redeemedAt" DESC)',
    description: 'Redeemed gift cards by user'
  }
];

async function applyIndexes() {
  console.log('🚀 Applying Performance Optimization Indexes...\n');

  let successCount = 0;
  let errorCount = 0;

  for (const index of indexes) {
    try {
      console.log(`📝 Creating ${index.name}...`);
      console.log(`   Purpose: ${index.description}`);
      
      await prisma.$executeRawUnsafe(index.sql);
      
      console.log(`   ✅ Success\n`);
      successCount++;
    } catch (error: any) {
      console.log(`   ❌ Error: ${error.message}\n`);
      errorCount++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 INDEX INSTALLATION SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Successfully created: ${successCount} indexes`);
  console.log(`❌ Errors: ${errorCount}`);
  console.log(`📝 Total: ${indexes.length} indexes`);

  // Check if indexes were created
  console.log('\n🔍 Verifying indexes...\n');
  
  const result = await prisma.$queryRaw<any[]>`
    SELECT indexname, tablename
    FROM pg_indexes
    WHERE indexname LIKE 'idx_%'
    ORDER BY tablename, indexname;
  `;

  console.log('Created indexes:');
  result.forEach((row: any) => {
    console.log(`  - ${row.indexname} on ${row.tablename}`);
  });

  await prisma.$disconnect();
}

applyIndexes()
  .catch((error) => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
