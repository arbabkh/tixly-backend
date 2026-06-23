-- CreateTable
CREATE TABLE "LotteryRoom" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "intervalType" TEXT NOT NULL,
    "intervalCount" INTEGER NOT NULL,
    "payoutAmount" DOUBLE PRECISION NOT NULL,
    "minTickets" INTEGER NOT NULL,
    "maxParticipants" INTEGER,
    "type" TEXT NOT NULL,
    "iconUrl" TEXT,
    "joinCooldown" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LotteryRoom_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LotteryRoom_name_key" ON "LotteryRoom"("name");
