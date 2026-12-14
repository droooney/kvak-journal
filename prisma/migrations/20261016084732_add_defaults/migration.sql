-- AlterTable
ALTER TABLE "KvakJournalLevelData" ALTER COLUMN "isSolved" SET DEFAULT false;

-- AlterTable
ALTER TABLE "KvakJournalSetData" ALTER COLUMN "isPresentClaimed" SET DEFAULT false,
ALTER COLUMN "isAttempted" SET DEFAULT false;
