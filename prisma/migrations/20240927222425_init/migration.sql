-- CreateEnum
CREATE TYPE "DrBotUserState" AS ENUM ('First', 'Waiting');

-- CreateTable
CREATE TABLE "DrBotUserData" (
    "telegramUserId" INTEGER NOT NULL,
    "state" "DrBotUserState" NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "DrBotUserData_telegramUserId_key" ON "DrBotUserData"("telegramUserId");
