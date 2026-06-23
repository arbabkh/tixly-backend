/*
  Warnings:

  - You are about to drop the column `category` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `country` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `currency` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `imageUrl` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `minGems` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `minTickets` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `provider` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `value` on the `GiftCard` table. All the data in the column will be lost.
  - You are about to drop the column `codeId` on the `GiftCardAuditLog` table. All the data in the column will be lost.
  - You are about to drop the `GiftCardCode` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `GiftCardRedemption` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[codeHash]` on the table `GiftCard` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `codeHash` to the `GiftCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `encryptedCode` to the `GiftCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `expiresAt` to the `GiftCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `iv` to the `GiftCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `packageId` to the `GiftCard` table without a default value. This is not possible if the table is not empty.
  - Added the required column `salt` to the `GiftCard` table without a default value. This is not possible if the table is not empty.

*/

-- ============================================
-- CLEANUP OLD DATA BEFORE MIGRATION
-- ============================================
DELETE FROM "GiftCardRedemption";
DELETE FROM "GiftCardCode";
DELETE FROM "GiftCardAuditLog";
DELETE FROM "GiftCard";

-- DropForeignKey
ALTER TABLE "GiftCardAuditLog" DROP CONSTRAINT "GiftCardAuditLog_codeId_fkey";

-- DropForeignKey
ALTER TABLE "GiftCardCode" DROP CONSTRAINT "GiftCardCode_giftCardId_fkey";

-- DropForeignKey
ALTER TABLE "GiftCardRedemption" DROP CONSTRAINT "GiftCardRedemption_codeId_fkey";

-- DropForeignKey
ALTER TABLE "GiftCardRedemption" DROP CONSTRAINT "GiftCardRedemption_giftCardId_fkey";

-- DropForeignKey
ALTER TABLE "GiftCardRedemption" DROP CONSTRAINT "GiftCardRedemption_userId_fkey";

-- DropIndex
DROP INDEX "GiftCard_country_isActive_category_idx";

-- DropIndex
DROP INDEX "GiftCard_value_currency_idx";

-- DropIndex
DROP INDEX "GiftCardAuditLog_codeId_timestamp_idx";

-- AlterTable
ALTER TABLE "GiftCard" DROP COLUMN "category",
DROP COLUMN "country",
DROP COLUMN "currency",
DROP COLUMN "description",
DROP COLUMN "imageUrl",
DROP COLUMN "isActive",
DROP COLUMN "minGems",
DROP COLUMN "minTickets",
DROP COLUMN "name",
DROP COLUMN "provider",
DROP COLUMN "value",
ADD COLUMN     "batchId" TEXT,
ADD COLUMN     "codeHash" TEXT NOT NULL,
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "encryptedCode" TEXT NOT NULL,
ADD COLUMN     "encryptedPin" TEXT,
ADD COLUMN     "encryptedUrl" TEXT,
ADD COLUMN     "expiresAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "isUsed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "iv" TEXT NOT NULL,
ADD COLUMN     "keyVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "packageId" TEXT NOT NULL,
ADD COLUMN     "pinHash" TEXT,
ADD COLUMN     "salt" TEXT NOT NULL,
ADD COLUMN     "urlHash" TEXT;

-- AlterTable
ALTER TABLE "GiftCardAuditLog" DROP COLUMN "codeId",
ADD COLUMN     "deviceId" TEXT,
ADD COLUMN     "giftCardId" TEXT;

-- DropTable
DROP TABLE "GiftCardCode";

-- DropTable
DROP TABLE "GiftCardRedemption";

-- DropEnum
DROP TYPE "GiftCardCategory";

-- DropEnum
DROP TYPE "GiftCardCodeStatus";

-- DropEnum
DROP TYPE "RedemptionStatus";

-- CreateTable
CREATE TABLE "Package" (
    "id" TEXT NOT NULL,
    "packageName" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "minTickets" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Package_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClaimedPackage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "ticketsSpent" INTEGER NOT NULL,
    "claimIP" TEXT,
    "userAgent" TEXT,
    "deviceId" TEXT,
    "claimedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClaimedPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RedeemedGiftCard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "redeemedIP" TEXT,
    "userAgent" TEXT,
    "deviceId" TEXT,
    "redeemedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RedeemedGiftCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Package_isActive_value_idx" ON "Package"("isActive", "value");

-- CreateIndex
CREATE UNIQUE INDEX "Package_packageName_key" ON "Package"("packageName");

-- CreateIndex
CREATE UNIQUE INDEX "ClaimedPackage_giftCardId_key" ON "ClaimedPackage"("giftCardId");

-- CreateIndex
CREATE INDEX "ClaimedPackage_userId_claimedAt_idx" ON "ClaimedPackage"("userId", "claimedAt");

-- CreateIndex
CREATE INDEX "ClaimedPackage_packageId_idx" ON "ClaimedPackage"("packageId");

-- CreateIndex
CREATE INDEX "ClaimedPackage_expiresAt_idx" ON "ClaimedPackage"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "RedeemedGiftCard_giftCardId_key" ON "RedeemedGiftCard"("giftCardId");

-- CreateIndex
CREATE INDEX "RedeemedGiftCard_userId_redeemedAt_idx" ON "RedeemedGiftCard"("userId", "redeemedAt");

-- CreateIndex
CREATE INDEX "RedeemedGiftCard_giftCardId_idx" ON "RedeemedGiftCard"("giftCardId");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCard_codeHash_key" ON "GiftCard"("codeHash");

-- CreateIndex
CREATE INDEX "GiftCard_packageId_isUsed_idx" ON "GiftCard"("packageId", "isUsed");

-- CreateIndex
CREATE INDEX "GiftCard_isUsed_expiresAt_idx" ON "GiftCard"("isUsed", "expiresAt");

-- CreateIndex
CREATE INDEX "GiftCard_batchId_idx" ON "GiftCard"("batchId");

-- CreateIndex
CREATE INDEX "GiftCardAuditLog_giftCardId_timestamp_idx" ON "GiftCardAuditLog"("giftCardId", "timestamp");

-- AddForeignKey
ALTER TABLE "GiftCard" ADD CONSTRAINT "GiftCard_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimedPackage" ADD CONSTRAINT "ClaimedPackage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimedPackage" ADD CONSTRAINT "ClaimedPackage_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "Package"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimedPackage" ADD CONSTRAINT "ClaimedPackage_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RedeemedGiftCard" ADD CONSTRAINT "RedeemedGiftCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RedeemedGiftCard" ADD CONSTRAINT "RedeemedGiftCard_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardAuditLog" ADD CONSTRAINT "GiftCardAuditLog_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE SET NULL ON UPDATE CASCADE;
