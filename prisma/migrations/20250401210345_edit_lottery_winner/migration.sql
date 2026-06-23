-- AddForeignKey
ALTER TABLE "LotteryWinner" ADD CONSTRAINT "LotteryWinner_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
