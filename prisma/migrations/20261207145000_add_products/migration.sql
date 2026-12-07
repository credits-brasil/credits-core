-- Produtos que podem ser liberados para as empresas. A integração de cada um continua no código.
CREATE TYPE "ProductType" AS ENUM ('SPC');

CREATE TABLE "products" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "ProductType" NOT NULL DEFAULT 'SPC',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("code")
);

INSERT INTO "products" ("code", "name", "type", "sortOrder") VALUES
  ('325', '325 - SPC MAXI', 'SPC', 1),
  ('629', '629 - SPC POSITIVO INTERMEDIÁRIO PJ', 'SPC', 2),
  ('695', '695 - SPC MAIS', 'SPC', 3),
  ('668', '668 - SPC AVANÇADA PJ', 'SPC', 4),
  ('323', '323 - NOVO SPC MIX MAIS', 'SPC', 5),
  ('337', '337 - SPC RELATÓRIO PJ', 'SPC', 6);

-- O Prisma mantém updatedAt sem valor padrão (@updatedAt): o padrão só serviu para a carga inicial.
ALTER TABLE "products" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- Produtos de cada insumo passam a apontar para a tabela products.
ALTER TABLE "product_inputs" ADD CONSTRAINT "product_inputs_productCode_fkey" FOREIGN KEY ("productCode") REFERENCES "products"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ajustes nas migrações anteriores para ficarem iguais ao que o Prisma gera a partir do schema:
-- listas (String[]) não têm NOT NULL e @updatedAt não tem valor padrão.
ALTER TABLE "companies" ALTER COLUMN "products" DROP NOT NULL;
ALTER TABLE "company_users" ALTER COLUMN "products" DROP NOT NULL;
ALTER TABLE "product_inputs" ALTER COLUMN "updatedAt" DROP DEFAULT;
