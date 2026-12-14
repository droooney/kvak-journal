/*
  Warnings:

  - You are about to drop the column `levelId` on the `PresentData` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[setId]` on the table `PresentData` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `setId` to the `PresentData` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "PresentData_levelId_key";

-- AlterTable
ALTER TABLE "PresentData" DROP COLUMN "levelId",
ADD COLUMN     "setId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "PresentData_setId_key" ON "PresentData"("setId");
