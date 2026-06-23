/*
  Warnings:

  - You are about to drop the column `lotteryId` on the `LotteryEntry` table. All the data in the column will be lost.
  - You are about to drop the column `lotteryId` on the `LotteryWinner` table. All the data in the column will be lost.
  - You are about to drop the `Lottery` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `instanceId` to the `LotteryEntry` table without a default value. This is not possible if the table is not empty.
  - Added the required column `instanceId` to the `LotteryWinner` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "LotteryEntry" DROP CONSTRAINT "LotteryEntry_lotteryId_fkey";

-- DropForeignKey
ALTER TABLE "LotteryWinner" DROP CONSTRAINT "LotteryWinner_lotteryId_fkey";

-- AlterTable
ALTER TABLE "LotteryEntry" DROP COLUMN "lotteryId",
ADD COLUMN     "instanceId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LotteryWinner" DROP COLUMN "lotteryId",
ADD COLUMN     "instanceId" TEXT NOT NULL;

-- DropTable
DROP TABLE "Lottery";

-- AddForeignKey
ALTER TABLE "LotteryEntry" ADD CONSTRAINT "LotteryEntry_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "LotteryInstance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LotteryWinner" ADD CONSTRAINT "LotteryWinner_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "LotteryInstance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
