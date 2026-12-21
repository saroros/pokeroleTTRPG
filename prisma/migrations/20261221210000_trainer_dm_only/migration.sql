-- Trainer, die nur die Spielleitung sieht
ALTER TABLE "Trainer" ADD COLUMN "dmOnly" BOOLEAN NOT NULL DEFAULT false;
