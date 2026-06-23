-- Spin economy: tokens earned by watching ads (1 per ADS_PER_SPIN_TOKEN ads).
ALTER TABLE "User" ADD COLUMN     "spinTokens" INTEGER NOT NULL DEFAULT 0;
