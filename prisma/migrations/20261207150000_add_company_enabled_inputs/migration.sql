-- Insumos habilitados para cada empresa, por produto e tipo de documento: { "325": { "CPF": ["78"] } }.
ALTER TABLE "companies" ADD COLUMN "enabledInputs" JSONB NOT NULL DEFAULT '{}';

-- Empresas já cadastradas: todos os insumos de cada produto que elas têm ficam habilitados.
UPDATE "companies" AS c
SET "enabledInputs" = COALESCE(
  (
    SELECT jsonb_object_agg(by_product."productCode", by_product.inputs)
    FROM (
      SELECT by_type."productCode", jsonb_object_agg(by_type."typeDocument", by_type.codes) AS inputs
      FROM (
        SELECT pi."productCode", pi."typeDocument"::TEXT AS "typeDocument", jsonb_agg(pi."inputCode" ORDER BY pi."inputCode") AS codes
        FROM "product_inputs" AS pi
        WHERE pi."productCode" = ANY (c."products")
        GROUP BY pi."productCode", pi."typeDocument"
      ) AS by_type
      GROUP BY by_type."productCode"
    ) AS by_product
  ),
  '{}'::JSONB
);
