/*
  Warnings:

  - Added the required column `isAttempted` to the `KvakJournalSetData` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "KvakJournalSetData" ADD COLUMN     "isAttempted" BOOLEAN NOT NULL;
