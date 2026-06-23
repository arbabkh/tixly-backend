-- CreateTable
CREATE TABLE "LotteryInstance" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "drawTime" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LotteryInstance_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "LotteryInstance" ADD CONSTRAINT "LotteryInstance_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "LotteryRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
