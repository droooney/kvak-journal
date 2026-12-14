/*
  Warnings:

  - You are about to drop the `KvakJournalUserData` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "KvakJournalHintType" AS ENUM ('GetCellBiome');

-- CreateEnum
CREATE TYPE "KvakJournalHintBiome" AS ENUM ('Water', 'Savanna', 'Desert', 'Grass', 'Swamp', 'Mountain', 'Snow', 'Forest', 'Empty');

-- DropTable
DROP TABLE "KvakJournalUserData";

-- CreateTable
CREATE TABLE "KvakJournalHintData" (
    "id" SERIAL NOT NULL,
    "telegramUserId" INTEGER NOT NULL,
    "levelId" TEXT NOT NULL,
    "type" "KvakJournalHintType" NOT NULL,
    "x" INTEGER NOT NULL,
    "y" INTEGER NOT NULL,
    "biome" "KvakJournalHintBiome" NOT NULL,

    CONSTRAINT "KvakJournalHintData_pkey" PRIMARY KEY ("id")
);
