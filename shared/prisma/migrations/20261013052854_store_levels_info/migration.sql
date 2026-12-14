/*
  Warnings:

  - You are about to drop the column `solvedLevelIds` on the `KvakJournalUserData` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "KvakJournalUserData" DROP COLUMN "solvedLevelIds",
ADD COLUMN     "levelsInfo" JSONB NOT NULL DEFAULT '[]';
