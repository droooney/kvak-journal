/*
  Warnings:

  - You are about to drop the column `levelsInfo` on the `KvakJournalUserData` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "KvakJournalUserData" DROP COLUMN "levelsInfo",
ADD COLUMN     "usedHintsCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "KvakJournalLevelData" (
    "telegramUserId" INTEGER NOT NULL,
    "levelId" TEXT NOT NULL,
    "isSolved" BOOLEAN NOT NULL
);

-- CreateTable
CREATE TABLE "KvakJournalSetData" (
    "telegramUserId" INTEGER NOT NULL,
    "setId" TEXT NOT NULL,
    "presentClaimed" BOOLEAN NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalLevelData_telegramUserId_levelId_key" ON "KvakJournalLevelData"("telegramUserId", "levelId");

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalSetData_telegramUserId_setId_key" ON "KvakJournalSetData"("telegramUserId", "setId");
