-- CreateEnum
CREATE TYPE "MissionFrequency" AS ENUM ('DAILY', 'ONCE');

-- AlterTable
ALTER TABLE "Mission" ADD COLUMN     "frequency" "MissionFrequency" NOT NULL DEFAULT 'ONCE';
