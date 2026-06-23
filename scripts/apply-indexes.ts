import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function applyIndexes() {
  console.log('🚀 Applying performance optimization indexes...\n');

  try {
    // Read the SQL file
    const sqlPath = path.join(__dirname, '../prisma/migrations/add_performance_indexes.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    // Split by semicolon and filter out comments
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`Found ${statements.length} SQL statements to execute\n`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      
      // Extract index name for logging
      const indexMatch = statement.match(/CREATE INDEX.*"([^"]+)"/);
      const indexName = indexMatch ? indexMatch[1] : `Statement ${i + 1}`;
      
      try {
        console.log(`⏳ Creating: ${indexName}...`);
        await prisma.$executeRawUnsafe(statement);
        console.log(`✅ Created: ${indexName}\n`);
      } catch (error: any) {
        if (error.message.includes('already exists')) {
          console.log(`⚠️  Already exists: ${indexName}\n`);
        } else {
          console.error(`❌ Failed: ${indexName}`);
          console.error(`   Error: ${error.message}\n`);
        }
      }
    }

    console.log('\n🎉 Index creation complete!\n');

    // Show index statistics
    console.log('📊 Checking index status...\n');
    
    const indexes = await prisma.$queryRaw`
      SELECT 
        schemaname,
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND (
          indexname LIKE 'idx_ticket_%' OR
          indexname LIKE 'idx_adview_%' OR
          indexname LIKE 'idx_user_%' OR
          indexname LIKE 'idx_package_%' OR
          indexname LIKE 'idx_giftcard_%' OR
          indexname LIKE 'idx_claimed_%' OR
          indexname LIKE 'idx_redeemed_%'
        )
      ORDER BY tablename, indexname;
    `;

    console.log('Created indexes:');
    console.table(indexes);

  } catch (error) {
    console.error('❌ Error applying indexes:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

applyIndexes();
