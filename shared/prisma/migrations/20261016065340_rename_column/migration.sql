/*
  Warnings:

  - You are about to drop the column `presentClaimed` on the `KvakJournalSetData` table. All the data in the column will be lost.
  - Added the required column `isPresentClaimed` to the `KvakJournalSetData` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "KvakJournalSetData" DROP COLUMN "presentClaimed",
ADD COLUMN     "isPresentClaimed" BOOLEAN NOT NULL;
