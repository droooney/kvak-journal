-- CreateEnum
CREATE TYPE "NionoUserState" AS ENUM ('First', 'Waiting');

-- CreateTable
CREATE TABLE "NionoUserData" (
    "telegramUserId" INTEGER NOT NULL,
    "state" "NionoUserState" NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "NionoUserData_telegramUserId_key" ON "NionoUserData"("telegramUserId");
