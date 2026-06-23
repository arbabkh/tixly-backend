-- Ad view economics: ad type, tickets granted, sponsorship tracking
ALTER TABLE "AdView" ADD COLUMN IF NOT EXISTS "adType" TEXT NOT NULL DEFAULT 'STANDARD';
ALTER TABLE "AdView" ADD COLUMN IF NOT EXISTS "ticketsGranted" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "AdView" ADD COLUMN IF NOT EXISTS "sponsorshipId" TEXT;

CREATE INDEX IF NOT EXISTS "AdView_userId_adType_watchedAt_idx" ON "AdView"("userId", "adType", "watchedAt");
