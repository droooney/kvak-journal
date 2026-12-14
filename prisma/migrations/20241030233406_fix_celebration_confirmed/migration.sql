/*
  Warnings:

  - You are about to drop the column `celebrationConfirmed` on the `DrBotUserData` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "DrBotUserData" DROP COLUMN "celebrationConfirmed";

-- AlterTable
ALTER TABLE "NionoUserData" ADD COLUMN     "celebrationConfirmed" BOOLEAN NOT NULL DEFAULT false;
