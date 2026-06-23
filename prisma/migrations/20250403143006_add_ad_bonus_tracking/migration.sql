-- CreateTable
CREATE TABLE "AdBonusReward" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "milestone" INTEGER NOT NULL,

    CONSTRAINT "AdBonusReward_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "AdBonusReward" ADD CONSTRAINT "AdBonusReward_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
