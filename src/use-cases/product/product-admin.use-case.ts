import {
  findProductByCode,
  listProducts,
  setProductsOrder,
  updateProduct,
} from "@/repositories/product.repository";
import { FriendlyError } from "@/utils";

const PRODUCT_NAME_MAX_LENGTH = 120;

function productNotFound(context: string) {
  return new FriendlyError({ message: "Produto não encontrado.", context, code: 404 });
}

/** Edita nome e situação (ativo/inativo) de um produto. */
export async function productUpdateUseCase(code: string, input: { name?: unknown; active?: unknown }) {
  const product = await findProductByCode(code);
  if (!product) throw productNotFound("product.update.notFound");

  const data: { name?: string; active?: boolean } = {};

  if (input.name !== undefined) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > PRODUCT_NAME_MAX_LENGTH) {
      throw new FriendlyError({
        message: `Informe um nome de produto com até ${PRODUCT_NAME_MAX_LENGTH} caracteres.`,
        context: "product.update.name",
        code: 400,
      });
    }
    data.name = name;
  }

  if (input.active !== undefined) {
    if (typeof input.active !== "boolean") {
      throw new FriendlyError({
        message: "Situação do produto inválida.",
        context: "product.update.active",
        code: 400,
      });
    }
    data.active = input.active;
  }

  return updateProduct(code, data);
}

/** Recebe todos os códigos na nova ordem de exibição. */
export async function productReorderUseCase(codes: unknown) {
  const known = (await listProducts()).map((product) => product.code);
  const list = Array.isArray(codes) ? codes.map((code) => String(code).trim()) : [];
  const sameSet =
    list.length === known.length &&
    new Set(list).size === list.length &&
    list.every((code) => known.includes(code));

  if (!sameSet) {
    throw new FriendlyError({
      message: "A nova ordem precisa conter todos os produtos, uma vez cada.",
      context: "product.reorder.validation",
      code: 400,
    });
  }

  await setProductsOrder(list);
  return listProducts();
}

/** Produtos ativos, na ordem de exibição (menu do app do cliente). */
export async function productCatalogUseCase() {
  const products = await listProducts();
  return products
    .filter((product) => product.active)
    .map(({ code, name, type }) => ({ code, name, type }));
}
