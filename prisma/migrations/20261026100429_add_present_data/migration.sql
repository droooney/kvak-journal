-- CreateTable
CREATE TABLE "KvakJournalPresentData" (
    "setId" TEXT NOT NULL,
    "description" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "KvakJournalPresentData_setId_key" ON "KvakJournalPresentData"("setId");
