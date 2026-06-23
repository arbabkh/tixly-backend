-- AlterTable
ALTER TABLE "User" ADD COLUMN     "withdrawalThreshold" DOUBLE PRECISION NOT NULL DEFAULT 100;

-- AlterTable
ALTER TABLE "WithdrawalRequest" ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "transactionReference" TEXT;
