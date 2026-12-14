/*
  Warnings:

  - You are about to drop the `NionoData` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `NionoUserData` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE "NionoData";

-- DropTable
DROP TABLE "NionoUserData";

-- DropEnum
DROP TYPE "NionoUserState";

-- CreateTable
CREATE TABLE "KvakJournalUserData" (
    "telegramUserId" INTEGER NOT NULL,
    "passedLevelIds" JSONB NOT NULL DEFAULT '[]'
);

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalUserData_telegramUserId_key" ON "KvakJournalUserData"("telegramUserId");
