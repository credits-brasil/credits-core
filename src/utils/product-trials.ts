import { FriendlyError } from "./friendly-error";

/**
 * Degustação de um produto na empresa: período (datas de Brasília, inclusivas)
 * e quantas consultas a empresa pode fazer no produto dentro dele.
 */
export interface ProductTrial {
  startsAt: string; // AAAA-MM-DD
  endsAt: string; // AAAA-MM-DD
  maxConsultations: number;
}

/** Degustações da empresa por código de produto: { "325": { startsAt, endsAt, maxConsultations } }. */
export type ProductTrialsMap = Record<string, ProductTrial>;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
// Brasília não tem horário de verão desde 2019.
const BRASILIA_OFFSET = "-03:00";

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isValidTrial(value: unknown): value is ProductTrial {
  if (!value || typeof value !== "object") return false;
  const trial = value as Record<string, unknown>;
  return (
    isValidDate(trial.startsAt) &&
    isValidDate(trial.endsAt) &&
    trial.startsAt <= trial.endsAt &&
    Number.isInteger(trial.maxConsultations) &&
    (trial.maxConsultations as number) > 0
  );
}

/** Lê o JSON gravado no banco, ignorando entradas inválidas. */
export function parseProductTrials(value: unknown): ProductTrialsMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const result: ProductTrialsMap = {};
  for (const [productCode, trial] of Object.entries(value as Record<string, unknown>)) {
    if (isValidTrial(trial)) {
      result[productCode] = {
        startsAt: trial.startsAt,
        endsAt: trial.endsAt,
        maxConsultations: trial.maxConsultations,
      };
    }
  }
  return result;
}

/**
 * Valida as degustações enviadas pelo manager e mantém só as dos produtos da empresa.
 * Uma degustação inválida recusa o salvamento em vez de ser descartada sem aviso.
 */
export function normalizeProductTrials(value: unknown, companyProducts: string[]): ProductTrialsMap {
  if (value === null || value === undefined) return {};

  if (typeof value !== "object" || Array.isArray(value)) {
    throw invalidTrialError();
  }

  const result: ProductTrialsMap = {};
  for (const [productCode, trial] of Object.entries(value as Record<string, unknown>)) {
    if (!companyProducts.includes(productCode)) continue;
    if (!isValidTrial(trial)) throw invalidTrialError(productCode);

    result[productCode] = {
      startsAt: trial.startsAt,
      endsAt: trial.endsAt,
      maxConsultations: trial.maxConsultations,
    };
  }
  return result;
}

function invalidTrialError(productCode?: string) {
  return new FriendlyError({
    message: `Degustação inválida${productCode ? ` no produto ${productCode}` : ""}: informe início, fim (igual ou depois do início) e o máximo de consultas (maior que zero).`,
    context: "company.productTrials.validation",
    code: 400,
  });
}

/** Início (inclusive) e fim (exclusivo: 0h do dia seguinte ao último) da degustação, no horário de Brasília. */
export function getTrialWindow(trial: ProductTrial) {
  const start = new Date(`${trial.startsAt}T00:00:00${BRASILIA_OFFSET}`);
  const end = new Date(new Date(`${trial.endsAt}T00:00:00${BRASILIA_OFFSET}`).getTime() + DAY_MS);
  return { start, end };
}

export function isWithinTrial(trial: ProductTrial, now: Date = new Date()) {
  const { start, end } = getTrialWindow(trial);
  return now >= start && now < end;
}

/** AAAA-MM-DD → DD/MM/AAAA, para as mensagens. */
export function formatTrialDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}
