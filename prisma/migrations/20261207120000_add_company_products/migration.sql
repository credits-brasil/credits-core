-- Produtos SPC liberados para cada empresa (códigos como '325').
ALTER TABLE "companies" ADD COLUMN "products" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- As empresas que já existiam usavam todos os produtos: continuam com todos liberados.
UPDATE "companies" SET "products" = ARRAY['325', '629', '695', '668', '323', '337']::TEXT[];
