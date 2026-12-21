-- AlterTable
ALTER TABLE "FightConfig" ADD COLUMN     "activeEntryId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "round" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Trainer" ADD COLUMN     "isNpc" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "FightLog" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'info',
    "text" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FightLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FightLog_createdAt_idx" ON "FightLog"("createdAt");

