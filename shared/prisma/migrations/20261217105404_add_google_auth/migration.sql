/*
  Warnings:

  - A unique constraint covering the columns `[googleUserId]` on the table `KvakJournalUser` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "KvakJournalAuthType" ADD VALUE 'google';

-- AlterTable
ALTER TABLE "KvakJournalUser" ADD COLUMN     "googleUserId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalUser_googleUserId_key" ON "KvakJournalUser"("googleUserId");
