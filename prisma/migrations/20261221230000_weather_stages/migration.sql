-- AlterTable
ALTER TABLE "FightConfig" ADD COLUMN     "terrain" TEXT NOT NULL DEFAULT 'NONE',
ADD COLUMN     "weather" TEXT NOT NULL DEFAULT 'NONE';

-- AlterTable
ALTER TABLE "FightEntry" ADD COLUMN     "stages" JSONB NOT NULL DEFAULT '{}';

