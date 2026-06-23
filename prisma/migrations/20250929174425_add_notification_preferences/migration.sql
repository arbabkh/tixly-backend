-- CreateEnum
CREATE TYPE "GiftCardCategory" AS ENUM ('FIVE_DOLLAR', 'TEN_DOLLAR', 'TWENTY_DOLLAR', 'FIFTY_DOLLAR', 'HUNDRED_DOLLAR');

-- CreateEnum
CREATE TYPE "GiftCardCodeStatus" AS ENUM ('AVAILABLE', 'REDEEMED', 'EXPIRED', 'DISABLED', 'QUARANTINED');

-- CreateEnum
CREATE TYPE "RedemptionStatus" AS ENUM ('PENDING', 'PROCESSING', 'DELIVERED', 'FAILED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('MOBILE', 'WEB', 'TABLET');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('LOTTERY_WIN', 'LOTTERY_DRAW', 'MISSION_COMPLETE', 'MISSION_AVAILABLE', 'GIFT_CARD_DELIVERED', 'BALANCE_UPDATE', 'LEVEL_UP', 'DAILY_BONUS', 'SYSTEM_ANNOUNCEMENT', 'PROMOTIONAL', 'REMINDER');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'READ', 'CLICKED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "OTPType" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "emailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "pushNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "EmailOTP" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "otp" TEXT NOT NULL,
    "type" "OTPType" NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailOTP_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCard" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'Unknown',
    "country" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "category" "GiftCardCategory" NOT NULL DEFAULT 'TEN_DOLLAR',
    "minGems" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCardCode" (
    "id" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "pinHash" TEXT,
    "urlHash" TEXT,
    "encryptedCode" TEXT,
    "encryptedPin" TEXT,
    "encryptedUrl" TEXT,
    "salt" TEXT NOT NULL,
    "iv" TEXT,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "status" "GiftCardCodeStatus" NOT NULL DEFAULT 'AVAILABLE',
    "batchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT,
    "lastAccessedAt" TIMESTAMP(3),
    "accessCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "GiftCardCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCardRedemption" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "gemsSpent" INTEGER NOT NULL,
    "exchangeRate" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "actualValue" DOUBLE PRECISION,
    "status" "RedemptionStatus" NOT NULL DEFAULT 'PENDING',
    "redemptionIP" TEXT,
    "userAgent" TEXT,
    "deviceId" TEXT,
    "redeemedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "deliveryMethod" TEXT,
    "deliveryProof" TEXT,

    CONSTRAINT "GiftCardRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCardAuditLog" (
    "id" TEXT NOT NULL,
    "codeId" TEXT,
    "action" TEXT NOT NULL,
    "actorType" TEXT NOT NULL,
    "actorId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "sessionId" TEXT,
    "details" JSONB,
    "success" BOOLEAN NOT NULL DEFAULT true,
    "errorMessage" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GiftCardAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDevice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "fcmToken" TEXT NOT NULL,
    "deviceType" "DeviceType" NOT NULL,
    "deviceId" TEXT,
    "platform" TEXT,
    "appVersion" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastUsed" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deviceId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "imageUrl" TEXT,
    "data" JSONB,
    "type" "NotificationType" NOT NULL,
    "category" TEXT,
    "referenceId" TEXT,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "fcmMessageId" TEXT,
    "fcmResponse" JSONB,
    "errorMessage" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "priority" "NotificationPriority" NOT NULL DEFAULT 'NORMAL',
    "sound" TEXT,
    "badge" INTEGER,
    "canSchedule" BOOLEAN NOT NULL DEFAULT false,
    "maxRetries" INTEGER NOT NULL DEFAULT 3,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EmailOTP_email_type_idx" ON "EmailOTP"("email", "type");

-- CreateIndex
CREATE INDEX "GiftCard_country_isActive_category_idx" ON "GiftCard"("country", "isActive", "category");

-- CreateIndex
CREATE INDEX "GiftCard_value_currency_idx" ON "GiftCard"("value", "currency");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardCode_codeHash_key" ON "GiftCardCode"("codeHash");

-- CreateIndex
CREATE INDEX "GiftCardCode_giftCardId_status_idx" ON "GiftCardCode"("giftCardId", "status");

-- CreateIndex
CREATE INDEX "GiftCardCode_batchId_idx" ON "GiftCardCode"("batchId");

-- CreateIndex
CREATE INDEX "GiftCardCode_createdAt_idx" ON "GiftCardCode"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardRedemption_codeId_key" ON "GiftCardRedemption"("codeId");

-- CreateIndex
CREATE INDEX "GiftCardRedemption_userId_redeemedAt_idx" ON "GiftCardRedemption"("userId", "redeemedAt");

-- CreateIndex
CREATE INDEX "GiftCardRedemption_status_redeemedAt_idx" ON "GiftCardRedemption"("status", "redeemedAt");

-- CreateIndex
CREATE INDEX "GiftCardRedemption_expiresAt_idx" ON "GiftCardRedemption"("expiresAt");

-- CreateIndex
CREATE INDEX "GiftCardAuditLog_codeId_timestamp_idx" ON "GiftCardAuditLog"("codeId", "timestamp");

-- CreateIndex
CREATE INDEX "GiftCardAuditLog_actorId_timestamp_idx" ON "GiftCardAuditLog"("actorId", "timestamp");

-- CreateIndex
CREATE INDEX "GiftCardAuditLog_action_timestamp_idx" ON "GiftCardAuditLog"("action", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "UserDevice_fcmToken_key" ON "UserDevice"("fcmToken");

-- CreateIndex
CREATE INDEX "UserDevice_userId_isActive_idx" ON "UserDevice"("userId", "isActive");

-- CreateIndex
CREATE INDEX "UserDevice_fcmToken_idx" ON "UserDevice"("fcmToken");

-- CreateIndex
CREATE INDEX "PushNotification_userId_type_status_idx" ON "PushNotification"("userId", "type", "status");

-- CreateIndex
CREATE INDEX "PushNotification_scheduledFor_idx" ON "PushNotification"("scheduledFor");

-- CreateIndex
CREATE INDEX "PushNotification_status_createdAt_idx" ON "PushNotification"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationTemplate_name_key" ON "NotificationTemplate"("name");

-- CreateIndex
CREATE INDEX "NotificationTemplate_type_category_isActive_idx" ON "NotificationTemplate"("type", "category", "isActive");

-- AddForeignKey
ALTER TABLE "GiftCardCode" ADD CONSTRAINT "GiftCardCode_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardRedemption" ADD CONSTRAINT "GiftCardRedemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardRedemption" ADD CONSTRAINT "GiftCardRedemption_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardRedemption" ADD CONSTRAINT "GiftCardRedemption_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "GiftCardCode"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GiftCardAuditLog" ADD CONSTRAINT "GiftCardAuditLog_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "GiftCardCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDevice" ADD CONSTRAINT "UserDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushNotification" ADD CONSTRAINT "PushNotification_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "UserDevice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PushNotification" ADD CONSTRAINT "PushNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
