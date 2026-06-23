-- Performance Optimization Indexes
-- Created: October 11, 2025
-- Purpose: Speed up user list queries and aggregations

-- Index for ticket counting by user (used in admin panel)
-- Speeds up: COUNT(*) WHERE userId = ? AND usedForRedemption = false
CREATE INDEX IF NOT EXISTS "idx_ticket_user_redemption" ON "Ticket"("userId", "usedForRedemption");

-- Index for ad view counting by user
-- Speeds up: COUNT(*) WHERE userId = ?
CREATE INDEX IF NOT EXISTS "idx_adview_user" ON "AdView"("userId");

-- Index for user ordering by creation date (used in getAllUsers)
-- Speeds up: ORDER BY createdAt DESC
CREATE INDEX IF NOT EXISTS "idx_user_created_desc" ON "User"("createdAt" DESC);

-- Index for user filtering by status
-- Speeds up: WHERE isBanned = ? or WHERE isVerified = ?
CREATE INDEX IF NOT EXISTS "idx_user_status" ON "User"("isBanned", "isVerified");

-- Index for last login ordering (useful for analytics)
CREATE INDEX IF NOT EXISTS "idx_user_last_login" ON "User"("lastLoginAt" DESC);

-- Composite index for package queries
CREATE INDEX IF NOT EXISTS "idx_package_active" ON "Package"("isActive");

-- Index for gift card lookups
CREATE INDEX IF NOT EXISTS "idx_giftcard_package" ON "GiftCard"("packageId", "status");

-- Index for claimed packages by user
CREATE INDEX IF NOT EXISTS "idx_claimed_package_user" ON "ClaimedPackage"("userId", "claimedAt" DESC);

-- Index for redeemed gift cards by user
CREATE INDEX IF NOT EXISTS "idx_redeemed_giftcard_user" ON "RedeemedGiftCard"("userId", "redeemedAt" DESC);

-- Performance monitoring
-- Run this to check index usage:
-- SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch 
-- FROM pg_stat_user_indexes 
-- ORDER BY idx_scan DESC;
