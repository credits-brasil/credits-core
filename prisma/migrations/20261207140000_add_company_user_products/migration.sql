-- Produtos que cada usuário pode consultar na empresa. Vale a interseção com os produtos da empresa.
ALTER TABLE "company_users" ADD COLUMN "products" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- Vínculos que já existiam continuam com acesso a todos os produtos que a empresa libera.
UPDATE "company_users" SET "products" = ARRAY['325', '629', '695', '668', '323', '337']::TEXT[];
