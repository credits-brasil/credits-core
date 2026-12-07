import { FastifyInstance } from "fastify";

import {
  productCatalogController,
  productDisabledInputsController,
  productListController,
  productReorderController,
  productUpdateController,
  productUpdateInputsController,
} from "@/controllers/product";

export async function productRoutes(server: FastifyInstance) {
  server.get("/api/products", productCatalogController);

  server.get("/api/products/disabled-inputs", productDisabledInputsController);

  server.get("/api/admin/products", productListController);

  server.put<{ Body: { codes: string[] } }>("/api/admin/products/order", productReorderController);

  server.patch<{
    Params: { code: string };
    Body: { name?: string; active?: boolean };
  }>("/api/admin/products/:code", productUpdateController);

  server.put<{
    Params: { code: string };
    Body: { typeDocument: "CPF" | "CNPJ"; enabledInputs: string[] };
  }>("/api/admin/products/:code/inputs", productUpdateInputsController);
}
