-- CreateTable
CREATE TABLE "PresentData" (
    "levelId" TEXT NOT NULL,
    "image" BYTEA NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "PresentData_levelId_key" ON "PresentData"("levelId");
