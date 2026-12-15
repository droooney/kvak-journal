-- CreateEnum
CREATE TYPE "KvakJournalAuthType" AS ENUM ('telegram');

-- AlterTable
ALTER TABLE "KvakJournalLevelData" ADD COLUMN     "userId" INTEGER;

-- AlterTable
ALTER TABLE "KvakJournalSetData" ADD COLUMN     "userId" INTEGER;

-- CreateTable
CREATE TABLE "KvakJournalUser" (
    "id" SERIAL NOT NULL,
    "authType" "KvakJournalAuthType" NOT NULL,
    "telegramUserId" INTEGER,

    CONSTRAINT "KvakJournalUser_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalUser_telegramUserId_key" ON "KvakJournalUser"("telegramUserId");
