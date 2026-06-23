/*
  Warnings:

  - You are about to drop the column `roomType` on the `Ticket` table. All the data in the column will be lost.
  - You are about to drop the column `usedInLotteryId` on the `Ticket` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "BadgeCategory" AS ENUM ('AD_ENGAGEMENT', 'TICKET_COLLECTION', 'DAILY_STREAKS', 'MISSIONS_CHALLENGES', 'SOCIAL_REFERRALS', 'GIFT_CARD_MILESTONES', 'HIDDEN_SURPRISE');

-- CreateEnum
CREATE TYPE "BadgeTier" AS ENUM ('BRONZE', 'SILVER', 'GOLD', 'SECRET', 'COSMETIC');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MissionAction" ADD VALUE 'LOGIN';
ALTER TYPE "MissionAction" ADD VALUE 'LOGIN_BEFORE_HOUR';
ALTER TYPE "MissionAction" ADD VALUE 'COMPLETE_MISSIONS';
ALTER TYPE "MissionAction" ADD VALUE 'REDEEM_GIFT_CARD';
ALTER TYPE "MissionAction" ADD VALUE 'MAINTAIN_STREAK';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "MissionType" ADD VALUE 'LIFETIME';
ALTER TYPE "MissionType" ADD VALUE 'HIDDEN';

-- AlterTable
ALTER TABLE "GiftCard" ADD COLUMN     "minTickets" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "minGems" SET DEFAULT 0;

-- AlterTable
ALTER TABLE "Mission" ADD COLUMN     "badgeId" TEXT,
ADD COLUMN     "iconUrl" TEXT,
ADD COLUMN     "rewardXP" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Ticket" DROP COLUMN "roomType",
DROP COLUMN "usedInLotteryId",
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'AD_WATCH',
ADD COLUMN     "usedForRedemption" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastDailyMissionResetAt" TIMESTAMP(3),
ADD COLUMN     "lastStreakCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "lastWeeklyMissionResetAt" TIMESTAMP(3),
ADD COLUMN     "longestStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalAdsWatched" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalMissionsCompleted" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalReferrals" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "totalTicketsEarned" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "UserMissionProgress" ADD COLUMN     "lastResetAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Badge" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "BadgeCategory" NOT NULL,
    "tier" "BadgeTier" NOT NULL,
    "requirementType" TEXT NOT NULL,
    "requirementValue" INTEGER NOT NULL,
    "ticketReward" INTEGER NOT NULL DEFAULT 0,
    "specialReward" TEXT,
    "iconUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBadge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "isUnlocked" BOOLEAN NOT NULL DEFAULT false,
    "unlockedAt" TIMESTAMP(3),
    "rewardClaimed" BOOLEAN NOT NULL DEFAULT false,
    "claimedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserBadge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Badge_name_key" ON "Badge"("name");

-- CreateIndex
CREATE INDEX "Badge_category_tier_idx" ON "Badge"("category", "tier");

-- CreateIndex
CREATE INDEX "Badge_requirementType_idx" ON "Badge"("requirementType");

-- CreateIndex
CREATE INDEX "UserBadge_userId_isUnlocked_idx" ON "UserBadge"("userId", "isUnlocked");

-- CreateIndex
CREATE UNIQUE INDEX "UserBadge_userId_badgeId_key" ON "UserBadge"("userId", "badgeId");

-- CreateIndex
CREATE INDEX "Mission_type_isActive_idx" ON "Mission"("type", "isActive");

-- CreateIndex
CREATE INDEX "Ticket_userId_usedForRedemption_idx" ON "Ticket"("userId", "usedForRedemption");

-- CreateIndex
CREATE INDEX "UserMissionProgress_userId_completed_idx" ON "UserMissionProgress"("userId", "completed");

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
