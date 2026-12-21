-- AlterTable
ALTER TABLE "FightConfig" ADD COLUMN     "turnNote" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "PokemonInstance" ADD COLUMN     "conditionTurns" INTEGER NOT NULL DEFAULT 0;

