/*
  Warnings:

  - You are about to drop the column `telegramUserId` on the `KvakJournalLevelData` table. All the data in the column will be lost.
  - You are about to drop the column `telegramUserId` on the `KvakJournalSetData` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,levelId]` on the table `KvakJournalLevelData` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,setId]` on the table `KvakJournalSetData` will be added. If there are existing duplicate values, this will fail.
  - Made the column `userId` on table `KvakJournalLevelData` required. This step will fail if there are existing NULL values in that column.
  - Made the column `userId` on table `KvakJournalSetData` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "KvakJournalLevelData_telegramUserId_levelId_key";

-- DropIndex
DROP INDEX "KvakJournalSetData_telegramUserId_setId_key";

-- AlterTable
ALTER TABLE "KvakJournalLevelData" DROP COLUMN "telegramUserId",
ALTER COLUMN "userId" SET NOT NULL;

-- AlterTable
ALTER TABLE "KvakJournalSetData" DROP COLUMN "telegramUserId",
ALTER COLUMN "userId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalLevelData_userId_levelId_key" ON "KvakJournalLevelData"("userId", "levelId");

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalSetData_userId_setId_key" ON "KvakJournalSetData"("userId", "setId");
