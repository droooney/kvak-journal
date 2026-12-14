/*
  Warnings:

  - The values [WaitForComeBackAfterDecline] on the enum `NionoUserState` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "NionoUserState_new" AS ENUM ('First', 'Waiting', 'WantToTalk', 'WantToCelebrateBirthday', 'WaitForCelebrationConditionsConfirmation');
ALTER TABLE "NionoUserData" ALTER COLUMN "state" TYPE "NionoUserState_new" USING ("state"::text::"NionoUserState_new");
ALTER TYPE "NionoUserState" RENAME TO "NionoUserState_old";
ALTER TYPE "NionoUserState_new" RENAME TO "NionoUserState";
DROP TYPE "NionoUserState_old";
COMMIT;

-- AlterTable
ALTER TABLE "NionoUserData" ADD COLUMN     "celebrationDeclined" BOOLEAN NOT NULL DEFAULT false;
