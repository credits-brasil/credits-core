import { listProducts } from "@/repositories/product.repository";

/**
 * Valida e normaliza a lista de produtos recebida da API contra a tabela products.
 * Retorna null se não for uma lista, se estiver vazia ou se tiver código desconhecido.
 * A lista volta na ordem de exibição dos produtos.
 */
export async function normalizeProductCodes(value: unknown): Promise<string[] | null> {
  if (!Array.isArray(value)) return null;

  const codes = value.map((item) => String(item).trim());
  if (codes.length === 0) return null;

  const known = (await listProducts()).map((product) => product.code);
  if (codes.some((code) => !known.includes(code))) return null;

  return known.filter((code) => codes.includes(code));
}
