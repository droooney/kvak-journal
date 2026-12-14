-- AlterTable
ALTER TABLE "NionoUserData" ADD COLUMN     "celebrationLocationShared" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "celebrationPicked" BOOLEAN NOT NULL DEFAULT false;
