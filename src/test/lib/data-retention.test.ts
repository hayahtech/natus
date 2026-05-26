import { describe, it, expect } from "vitest";
import { dataLimiteRetencao, RETENTION_YEARS } from "@/lib/data-retention";

describe("data-retention", () => {
  it("RETENTION_YEARS e 5", () => {
    expect(RETENTION_YEARS).toBe(5);
  });

  it("dataLimiteRetencao retorna data 5 anos atras no formato YYYY-MM-DD", () => {
    const limite = dataLimiteRetencao();
    expect(limite).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const parsed = new Date(limite);
    const now = new Date();
    const diffYears = (now.getTime() - parsed.getTime()) / (365.25 * 24 * 60 * 60 * 1000);

    // Deve ser ~5 anos (tolerancia de 1 dia)
    expect(diffYears).toBeGreaterThan(4.99);
    expect(diffYears).toBeLessThan(5.01);
  });

  it("dataLimiteRetencao retorna string comparavel com datas ISO", () => {
    const limite = dataLimiteRetencao();

    // Uma data de 6 anos atras deve ser ANTES do limite
    const sixYearsAgo = new Date();
    sixYearsAgo.setFullYear(sixYearsAgo.getFullYear() - 6);
    const sixYearsAgoISO = sixYearsAgo.toISOString().slice(0, 10);
    expect(sixYearsAgoISO < limite).toBe(true);

    // Uma data de 4 anos atras deve ser DEPOIS do limite
    const fourYearsAgo = new Date();
    fourYearsAgo.setFullYear(fourYearsAgo.getFullYear() - 4);
    const fourYearsAgoISO = fourYearsAgo.toISOString().slice(0, 10);
    expect(fourYearsAgoISO > limite).toBe(true);
  });
});
