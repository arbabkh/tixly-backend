-- 🎰 Jackpot Machine - Database Migration Script
-- Run this script on your production database to add Jackpot Machine tables

-- ============================================
-- 1. Create SpinResult Table
-- ============================================

CREATE TABLE IF NOT EXISTS "SpinResult" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "quotaId" TEXT,
  "column1" TEXT NOT NULL,
  "column2" TEXT NOT NULL,
  "column3" TEXT NOT NULL,
  "rewardType" TEXT NOT NULL,
  "rewardAmount" INTEGER NOT NULL,
  "isJackpot" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SpinResult_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SpinResult_quotaId_fkey" FOREIGN KEY ("quotaId") REFERENCES "SpinQuota" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- ============================================
-- 2. Create SpinQuota Table
-- ============================================

CREATE TABLE IF NOT EXISTS "SpinQuota" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "freeSpinUsed" BOOLEAN NOT NULL DEFAULT false,
  "extraSpins" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SpinQuota_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "SpinQuota_userId_date_key" UNIQUE("userId", "date")
);

-- ============================================
-- 3. Create Indexes for Performance
-- ============================================

CREATE INDEX IF NOT EXISTS "SpinResult_userId_createdAt_idx" ON "SpinResult"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "SpinQuota_userId_date_idx" ON "SpinQuota"("userId", "date");

-- ============================================
-- 4. Verify Tables Created
-- ============================================

-- Check SpinResult table
SELECT 'SpinResult table created successfully' as status
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'SpinResult');

-- Check SpinQuota table
SELECT 'SpinQuota table created successfully' as status
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'SpinQuota');

-- ============================================
-- 5. Display Table Structures
-- ============================================

-- Show SpinResult structure
\echo '=== SpinResult Table Structure ==='
\d "SpinResult"

-- Show SpinQuota structure
\echo '=== SpinQuota Table Structure ==='
\d "SpinQuota"

-- ============================================
-- Migration Complete
-- ============================================

\echo '✅ Jackpot Machine database migration completed successfully!'

