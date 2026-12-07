import { getTrialWindow, isWithinTrial, normalizeProductTrials, parseProductTrials } from "./product-trials";

const trial = { startsAt: "2026-12-01", endsAt: "2026-12-10", maxConsultations: 20 };

describe("product trials", () => {
  it("usa o dia inteiro de Brasília nas duas pontas", () => {
    const { start, end } = getTrialWindow(trial);
    expect(start.toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(end.toISOString()).toBe("2026-12-11T03:00:00.000Z");
  });

  it("aceita consultas só dentro do período", () => {
    expect(isWithinTrial(trial, new Date("2026-12-01T02:59:59Z"))).toBe(false);
    expect(isWithinTrial(trial, new Date("2026-12-01T03:00:00Z"))).toBe(true);
    expect(isWithinTrial(trial, new Date("2026-12-11T02:59:59Z"))).toBe(true);
    expect(isWithinTrial(trial, new Date("2026-12-11T03:00:00Z"))).toBe(false);
  });

  it("mantém só os produtos da empresa", () => {
    expect(normalizeProductTrials({ "325": trial, "695": trial }, ["325"])).toEqual({ "325": trial });
  });

  it("recusa degustação inválida", () => {
    expect(() => normalizeProductTrials({ "325": { ...trial, endsAt: "2026-11-30" } }, ["325"])).toThrow();
    expect(() => normalizeProductTrials({ "325": { ...trial, maxConsultations: 0 } }, ["325"])).toThrow();
    expect(() => normalizeProductTrials({ "325": { ...trial, startsAt: "2026-02-30" } }, ["325"])).toThrow();
  });

  it("ignora entradas inválidas gravadas no banco", () => {
    expect(parseProductTrials({ "325": trial, "695": { startsAt: "x" } })).toEqual({ "325": trial });
  });
});
