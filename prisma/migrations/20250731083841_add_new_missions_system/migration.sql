/*
  Warnings:

  - The values [WATCH_ADS,ENTER_LOTTERIES,LOGIN_STREAK,SPEND_TICKETS,INVITE_FRIEND,NIGHT_ENTRY] on the enum `MissionType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `frequency` on the `Mission` table. All the data in the column will be lost.
  - You are about to drop the column `rewardXP` on the `Mission` table. All the data in the column will be lost.
  - You are about to drop the column `targetCount` on the `Mission` table. All the data in the column will be lost.
  - You are about to drop the `UserMission` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `action` to the `Mission` table without a default value. This is not possible if the table is not empty.
  - Added the required column `target` to the `Mission` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "MissionAction" AS ENUM ('WATCH_ADS', 'JOIN_ROOM', 'INVITE');

-- AlterEnum
BEGIN;
CREATE TYPE "MissionType_new" AS ENUM ('CONTINUOUS', 'DAILY', 'WEEKLY');
ALTER TABLE "Mission" ALTER COLUMN "type" TYPE "MissionType_new" USING ("type"::text::"MissionType_new");
ALTER TYPE "MissionType" RENAME TO "MissionType_old";
ALTER TYPE "MissionType_new" RENAME TO "MissionType";
DROP TYPE "MissionType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "UserMission" DROP CONSTRAINT "UserMission_missionId_fkey";

-- DropForeignKey
ALTER TABLE "UserMission" DROP CONSTRAINT "UserMission_userId_fkey";

-- DropIndex
DROP INDEX "Mission_title_key";

-- AlterTable
ALTER TABLE "Mission" DROP COLUMN "frequency",
DROP COLUMN "rewardXP",
DROP COLUMN "targetCount",
ADD COLUMN     "action" "MissionAction" NOT NULL,
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "rewardGems" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sequenceOrder" INTEGER,
ADD COLUMN     "target" INTEGER NOT NULL;

-- DropTable
DROP TABLE "UserMission";

-- DropEnum
DROP TYPE "MissionFrequency";

-- CreateTable
CREATE TABLE "UserMissionProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "missionId" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "claimed" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "claimedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserMissionProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDailyStats" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "adsWatchedToday" INTEGER NOT NULL DEFAULT 0,
    "roomsJoinedToday" INTEGER NOT NULL DEFAULT 0,
    "bronzeRoomsJoined" INTEGER NOT NULL DEFAULT 0,
    "silverRoomsJoined" INTEGER NOT NULL DEFAULT 0,
    "goldRoomsJoined" INTEGER NOT NULL DEFAULT 0,
    "platinumRoomsJoined" INTEGER NOT NULL DEFAULT 0,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserDailyStats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserMissionProgress_userId_missionId_key" ON "UserMissionProgress"("userId", "missionId");

-- CreateIndex
CREATE UNIQUE INDEX "UserDailyStats_userId_date_key" ON "UserDailyStats"("userId", "date");

-- AddForeignKey
ALTER TABLE "UserMissionProgress" ADD CONSTRAINT "UserMissionProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserMissionProgress" ADD CONSTRAINT "UserMissionProgress_missionId_fkey" FOREIGN KEY ("missionId") REFERENCES "Mission"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDailyStats" ADD CONSTRAINT "UserDailyStats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
