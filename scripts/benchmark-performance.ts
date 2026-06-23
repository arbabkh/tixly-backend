import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function benchmarkUserQueries() {
  console.log('⚡ Performance Benchmark - User List Query\n');
  console.log('='.repeat(60));

  try {
    // Get total users count
    const totalUsers = await prisma.user.count();
    console.log(`\n📊 Total users in database: ${totalUsers}\n`);

    // Benchmark 1: Optimized query (single query with aggregation)
    console.log('🚀 Testing OPTIMIZED query (with _count aggregation)...');
    const start1 = Date.now();
    
    const usersOptimized = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        _count: {
          select: {
            tickets: { where: { usedForRedemption: false } },
            ads: true
          }
        }
      },
      take: 50  // Test with 50 users
    });
    
    const end1 = Date.now();
    const time1 = end1 - start1;
    
    console.log(`✅ Completed in ${time1}ms`);
    console.log(`   Queries executed: 1 (single optimized query)`);
    console.log(`   Users fetched: ${usersOptimized.length}`);
    console.log(`   Avg time per user: ${(time1 / usersOptimized.length).toFixed(2)}ms\n`);

    // Benchmark 2: Old approach (N+1 queries) - simulate for comparison
    console.log('🐌 Testing OLD approach (N+1 queries)...');
    const start2 = Date.now();
    
    const usersOld = await prisma.user.findMany({
      select: { id: true, email: true, username: true },
      take: 50
    });
    
    // Simulate N+1 queries
    const usersWithCounts = await Promise.all(
      usersOld.map(async (user) => {
        const ticketCount = await prisma.ticket.count({
          where: { userId: user.id, usedForRedemption: false }
        });
        const adsCount = await prisma.adView.count({
          where: { userId: user.id }
        });
        return { ...user, tickets: ticketCount, ads: adsCount };
      })
    );
    
    const end2 = Date.now();
    const time2 = end2 - start2;
    
    console.log(`✅ Completed in ${time2}ms`);
    console.log(`   Queries executed: ${1 + (usersWithCounts.length * 2)} (1 + ${usersWithCounts.length} users × 2 counts)`);
    console.log(`   Users fetched: ${usersWithCounts.length}`);
    console.log(`   Avg time per user: ${(time2 / usersWithCounts.length).toFixed(2)}ms\n`);

    // Calculate improvement
    console.log('='.repeat(60));
    console.log('\n📈 PERFORMANCE IMPROVEMENT:');
    console.log(`   Old approach: ${time2}ms`);
    console.log(`   New approach: ${time1}ms`);
    console.log(`   Improvement: ${time2 - time1}ms faster (${((1 - time1/time2) * 100).toFixed(1)}% reduction)`);
    console.log(`   Speed multiplier: ${(time2/time1).toFixed(2)}x faster\n`);

    // Extrapolate for all users
    if (totalUsers > 50) {
      const estimatedOldTime = (time2 / 50) * totalUsers;
      const estimatedNewTime = (time1 / 50) * totalUsers;
      
      console.log('📊 ESTIMATED PERFORMANCE FOR ALL USERS:');
      console.log(`   Old approach: ${(estimatedOldTime/1000).toFixed(2)}s`);
      console.log(`   New approach: ${(estimatedNewTime/1000).toFixed(2)}s`);
      console.log(`   Time saved: ${((estimatedOldTime - estimatedNewTime)/1000).toFixed(2)}s\n`);
    }

    // Check index usage
    console.log('='.repeat(60));
    console.log('\n🔍 INDEX USAGE STATISTICS:\n');
    
    const indexStats = await prisma.$queryRaw`
      SELECT 
        schemaname,
        tablename,
        indexname,
        idx_scan as "timesUsed",
        idx_tup_read as "rowsRead",
        idx_tup_fetch as "rowsFetched"
      FROM pg_stat_user_indexes
      WHERE indexname LIKE 'idx_%'
      ORDER BY idx_scan DESC
      LIMIT 10;
    `;
    
    console.table(indexStats);

  } catch (error) {
    console.error('❌ Error running benchmark:', error);
  } finally {
    await prisma.$disconnect();
  }
}

benchmarkUserQueries();
