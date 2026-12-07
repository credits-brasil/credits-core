-- Insumos habilitados para cada usuário na empresa, por produto e tipo de documento.
ALTER TABLE "company_users" ADD COLUMN "enabledInputs" JSONB NOT NULL DEFAULT '{}';

-- Usuários já cadastrados: recebem os insumos habilitados da empresa nos produtos que eles têm.
UPDATE "company_users" AS cu
SET "enabledInputs" = COALESCE(
  (
    SELECT jsonb_object_agg(item.key, item.value)
    FROM "companies" AS c, jsonb_each(c."enabledInputs") AS item
    WHERE c."id" = cu."companyId" AND item.key = ANY (cu."products")
  ),
  '{}'::JSONB
);
