-- CreateTable
CREATE TABLE "AdMission" (
    "id" SERIAL NOT NULL,
    "viewsRequired" INTEGER NOT NULL,
    "rewardTickets" INTEGER NOT NULL,

    CONSTRAINT "AdMission_pkey" PRIMARY KEY ("id")
);
