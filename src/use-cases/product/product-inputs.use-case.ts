import { ProductType } from "@/generated/prisma/enums";
import { findProductByCode, listProducts as listProductRows } from "@/repositories/product.repository";
import {
  listProductInputs,
  listProductInputsFor,
  setProductInputsEnabled,
} from "@/repositories/product-input.repository";
import { FriendlyError } from "@/utils";

type TypeDocument = "CPF" | "CNPJ";

/** Insumos habilitados por produto e tipo de documento: { "325": { "CPF": ["78"], "CNPJ": [] } }. */
export type EnabledInputsMap = Record<string, Record<string, string[]>>;

const TYPE_DOCUMENTS: TypeDocument[] = ["CPF", "CNPJ"];

/**
 * Lê o JSON `enabledInputs` da empresa sem confiar no formato.
 * Produto presente com um tipo ausente = nenhum insumo daquele tipo habilitado.
 */
export function parseEnabledInputs(value: unknown): EnabledInputsMap {
  const result: EnabledInputsMap = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;

  for (const [productCode, byType] of Object.entries(value as Record<string, unknown>)) {
    if (!byType || typeof byType !== "object" || Array.isArray(byType)) continue;

    result[productCode] = {};
    for (const typeDocument of TYPE_DOCUMENTS) {
      const codes = (byType as Record<string, unknown>)[typeDocument];
      const clean = Array.isArray(codes)
        ? codes.map((code) => String(code).trim()).filter(Boolean)
        : [];
      result[productCode][typeDocument] = Array.from(new Set(clean));
    }
  }

  return result;
}

/**
 * Valida os insumos habilitados enviados pelo manager para cada produto da empresa:
 * só insumos que o produto oferece. Produto da empresa sem lista no envio
 * (por exemplo, recém-liberado) recebe todos os insumos do produto.
 */
export async function normalizeCompanyEnabledInputs(
  value: unknown,
  companyProducts: string[],
): Promise<EnabledInputsMap> {
  const parsed = parseEnabledInputs(value);
  const rows = await listProductInputs();
  const result: EnabledInputsMap = {};

  for (const productCode of companyProducts) {
    result[productCode] = {};

    for (const typeDocument of TYPE_DOCUMENTS) {
      const offered = rows
        .filter((row) => row.productCode === productCode && row.typeDocument === typeDocument)
        .map((row) => row.inputCode);
      const chosen = parsed[productCode]?.[typeDocument];

      result[productCode][typeDocument] = chosen
        ? offered.filter((code) => chosen.includes(code))
        : offered;
    }
  }

  return result;
}

/** Insumos habilitados nas duas listas (ex.: empresa e usuário), por produto e tipo de documento. */
export function intersectEnabledInputs(a: unknown, b: unknown): EnabledInputsMap {
  const left = parseEnabledInputs(a);
  const right = parseEnabledInputs(b);
  const result: EnabledInputsMap = {};

  for (const [productCode, byType] of Object.entries(left)) {
    result[productCode] = {};
    for (const typeDocument of TYPE_DOCUMENTS) {
      const allowed = right[productCode]?.[typeDocument] ?? [];
      result[productCode][typeDocument] = (byType[typeDocument] ?? []).filter((code) =>
        allowed.includes(code),
      );
    }
  }

  return result;
}

/**
 * Valida os insumos habilitados para o usuário em cada produto dele: só os que a empresa habilita.
 * Produto sem lista no envio (por exemplo, recém-liberado) recebe todos os insumos habilitados da empresa.
 */
export function normalizeUserEnabledInputs(
  value: unknown,
  userProducts: string[],
  companyEnabledInputs: unknown,
): EnabledInputsMap {
  const chosen = parseEnabledInputs(value);
  const company = parseEnabledInputs(companyEnabledInputs);
  const result: EnabledInputsMap = {};

  for (const productCode of userProducts) {
    result[productCode] = {};
    for (const typeDocument of TYPE_DOCUMENTS) {
      const offered = company[productCode]?.[typeDocument] ?? [];
      const picked = chosen[productCode]?.[typeDocument];
      result[productCode][typeDocument] = picked
        ? offered.filter((code) => picked.includes(code))
        : offered;
    }
  }

  return result;
}

export interface ProductInputItem {
  code: string;
  label: string;
  enabled: boolean;
}

export interface ProductWithInputs {
  code: string;
  name: string;
  type: ProductType;
  active: boolean;
  sortOrder: number;
  inputs: Partial<Record<TypeDocument, ProductInputItem[]>>;
}

/** Produtos com todos os insumos opcionais, habilitados ou não (tela do manager). */
export async function productListWithInputsUseCase(): Promise<ProductWithInputs[]> {
  const rows = await listProductInputs();

  const products = await listProductRows();

  return products.map(({ code, name, type, active, sortOrder }) => {
    const inputs: ProductWithInputs["inputs"] = {};

    for (const row of rows) {
      if (row.productCode !== code) continue;
      (inputs[row.typeDocument] ??= []).push({
        code: row.inputCode,
        label: row.label,
        enabled: row.enabled,
      });
    }

    return { code, name, type, active, sortOrder, inputs };
  });
}

/**
 * Códigos desabilitados, por produto e tipo de documento (app do cliente).
 * Devolve os desabilitados, e não os habilitados, pela mesma regra do backend:
 * insumo fora da configuração continua liberado.
 */
export async function productDisabledInputsUseCase() {
  const rows = await listProductInputs();
  const result: Record<string, Record<TypeDocument, string[]>> = {};

  for (const { code } of await listProductRows()) result[code] = { CPF: [], CNPJ: [] };

  for (const row of rows) {
    if (!row.enabled) result[row.productCode]?.[row.typeDocument].push(row.inputCode);
  }

  return result;
}

export async function productUpdateInputsUseCase(
  productCode: string,
  typeDocument: unknown,
  enabledInputs: unknown,
) {
  if (
    !(await findProductByCode(productCode)) ||
    (typeDocument !== "CPF" && typeDocument !== "CNPJ") ||
    !Array.isArray(enabledInputs)
  ) {
    throw new FriendlyError({
      message: "Dados inválidos para atualizar os insumos do produto.",
      context: "product.updateInputs.validation",
      code: 400,
    });
  }

  await setProductInputsEnabled(
    productCode,
    typeDocument,
    enabledInputs.map((code) => String(code).trim()),
  );

  const products = await productListWithInputsUseCase();
  return products.find((product) => product.code === productCode)!;
}

/**
 * Recusa insumos desligados no produto (tela de Produtos) ou não habilitados na empresa (cadastro da empresa).
 * Insumos fora da configuração seguem só a lista técnica de cada use-case.
 */
export async function assertProductInputsEnabled(
  productCode: string,
  typeDocument: TypeDocument,
  insumos: Array<string | number> | undefined,
  companyEnabledInputs?: unknown,
) {
  if (!Array.isArray(insumos) || insumos.length === 0) return;

  const companyEnabled =
    companyEnabledInputs === undefined
      ? undefined
      : new Set(parseEnabledInputs(companyEnabledInputs)[productCode]?.[typeDocument] ?? []);
  const inputs = await listProductInputsFor(productCode, typeDocument);
  const requested = new Set(insumos.map(String));
  const blocked = inputs.filter(
    (input) =>
      requested.has(input.inputCode) &&
      (!input.enabled || (companyEnabled !== undefined && !companyEnabled.has(input.inputCode))),
  );

  if (blocked.length > 0) {
    throw new FriendlyError({
      message: `Insumos não liberados para este produto: ${blocked
        .map((input) => input.label)
        .join(", ")}.`,
      context: "product.inputs.disabled",
      code: 400,
    });
  }
}
