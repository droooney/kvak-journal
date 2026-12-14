-- AlterTable
ALTER TABLE "NionoUserData" ADD COLUMN     "nionoLiveLocationMessageId" INTEGER,
ADD COLUMN     "userLiveLocationMessageId" INTEGER,
ADD COLUMN     "userLiveLocationPoints" JSONB NOT NULL DEFAULT '[]';
