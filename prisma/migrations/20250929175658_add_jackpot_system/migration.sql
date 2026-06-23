-- AlterEnum
ALTER TYPE "SpinRewardType" ADD VALUE 'GEMS';

-- CreateTable
CREATE TABLE "Jackpot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "gemAmount" INTEGER NOT NULL,
    "triggerType" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Jackpot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Jackpot_userId_idx" ON "Jackpot"("userId");

-- CreateIndex
CREATE INDEX "Jackpot_type_idx" ON "Jackpot"("type");

-- CreateIndex
CREATE INDEX "Jackpot_createdAt_idx" ON "Jackpot"("createdAt");

-- AddForeignKey
ALTER TABLE "Jackpot" ADD CONSTRAINT "Jackpot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
