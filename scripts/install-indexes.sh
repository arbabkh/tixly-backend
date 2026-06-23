#!/bin/bash

# Performance Indexes Installation Script
# Run this script to apply performance optimization indexes

echo "🚀 Applying Performance Optimization Indexes..."
echo ""

# Read database credentials from .env (only DATABASE_URL)
if [ -f .env ]; then
    export $(grep "^DATABASE_URL=" .env | xargs)
else
    echo "❌ Error: .env file not found or DATABASE_URL not set"
    exit 1
fi

# Apply indexes using psql
psql "$DATABASE_URL" << 'EOF'

-- Performance Optimization Indexes
-- Created: October 11, 2025

BEGIN;

-- Index for ticket counting by user (used in admin panel)
CREATE INDEX IF NOT EXISTS "idx_ticket_user_redemption" ON "Ticket"("userId", "usedForRedemption");
\echo '✅ Created: idx_ticket_user_redemption'

-- Index for ad view counting by user
CREATE INDEX IF NOT EXISTS "idx_adview_user" ON "AdView"("userId");
\echo '✅ Created: idx_adview_user'

-- Index for user ordering by creation date
CREATE INDEX IF NOT EXISTS "idx_user_created_desc" ON "User"("createdAt" DESC);
\echo '✅ Created: idx_user_created_desc'

-- Index for user filtering by status
CREATE INDEX IF NOT EXISTS "idx_user_status" ON "User"("isBanned", "isVerified");
\echo '✅ Created: idx_user_status'

-- Index for last login ordering
CREATE INDEX IF NOT EXISTS "idx_user_last_login" ON "User"("lastLoginAt" DESC);
\echo '✅ Created: idx_user_last_login'

-- Composite index for package queries
CREATE INDEX IF NOT EXISTS "idx_package_active" ON "Package"("isActive");
\echo '✅ Created: idx_package_active'

-- Index for gift card lookups
CREATE INDEX IF NOT EXISTS "idx_giftcard_package" ON "GiftCard"("packageId", "status");
\echo '✅ Created: idx_giftcard_package'

-- Index for claimed packages by user
CREATE INDEX IF NOT EXISTS "idx_claimed_package_user" ON "ClaimedPackage"("userId", "claimedAt" DESC);
\echo '✅ Created: idx_claimed_package_user'

-- Index for redeemed gift cards by user
CREATE INDEX IF NOT EXISTS "idx_redeemed_giftcard_user" ON "RedeemedGiftCard"("userId", "redeemedAt" DESC);
\echo '✅ Created: idx_redeemed_giftcard_user'

COMMIT;

\echo ''
\echo '🎉 All indexes created successfully!'
\echo ''
\echo '📊 Index Summary:'

SELECT 
    schemaname,
    tablename,
    indexname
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

EOF

echo ""
echo "✅ Index installation complete!"
