-- Admin and analytics performance indexes
-- NOTE: Keep schema.prisma index declarations in sync for non-partial indexes.

-- Ticket query acceleration
CREATE INDEX IF NOT EXISTS "Ticket_userId_createdAt_idx"
  ON "Ticket"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "Ticket_createdAt_idx"
  ON "Ticket"("createdAt");

CREATE INDEX IF NOT EXISTS "Ticket_source_createdAt_idx"
  ON "Ticket"("source", "createdAt");

CREATE INDEX IF NOT EXISTS "Ticket_usedForRedemption_createdAt_idx"
  ON "Ticket"("usedForRedemption", "createdAt");

-- Partial index for available-ticket lookups (usedForRedemption = false)
CREATE INDEX IF NOT EXISTS "Ticket_available_createdAt_idx"
  ON "Ticket"("createdAt")
  WHERE "usedForRedemption" = false;

-- Ad view timeline queries
CREATE INDEX IF NOT EXISTS "AdView_userId_watchedAt_idx"
  ON "AdView"("userId", "watchedAt");

CREATE INDEX IF NOT EXISTS "AdView_watchedAt_idx"
  ON "AdView"("watchedAt");

-- Gift-card redemption and claim timelines
CREATE INDEX IF NOT EXISTS "RedeemedGiftCard_redeemedAt_idx"
  ON "RedeemedGiftCard"("redeemedAt");

CREATE INDEX IF NOT EXISTS "ClaimedPackage_claimedAt_idx"
  ON "ClaimedPackage"("claimedAt");

-- Notification history queries
CREATE INDEX IF NOT EXISTS "PushNotification_createdAt_userId_idx"
  ON "PushNotification"("createdAt", "userId");
