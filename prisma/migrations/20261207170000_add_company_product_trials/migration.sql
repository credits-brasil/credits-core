-- Degustação por produto da empresa: período e máximo de consultas.
ALTER TABLE "companies" ADD COLUMN "productTrials" JSONB NOT NULL DEFAULT '{}';
