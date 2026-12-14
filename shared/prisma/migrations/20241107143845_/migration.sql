/*
  Warnings:

  - The primary key for the `NionoData` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - A unique constraint covering the columns `[id]` on the table `NionoData` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "NionoData" DROP CONSTRAINT "NionoData_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT;
DROP SEQUENCE "NionoData_id_seq";

-- CreateIndex
CREATE UNIQUE INDEX "NionoData_id_key" ON "NionoData"("id");
