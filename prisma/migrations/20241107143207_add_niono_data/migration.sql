-- CreateTable
CREATE TABLE "NionoData" (
    "id" SERIAL NOT NULL,
    "passedDistance" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "NionoData_pkey" PRIMARY KEY ("id")
);
