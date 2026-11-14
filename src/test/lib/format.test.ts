import { describe, it, expect } from "vitest";
import { fmt, formatCurrency, formatDate, formatDateFull, generateId, getGrowthEmoji, getMonthName } from "@/lib/format";

describe("formatCurrency / fmt", () => {
  it("recebe centavos e formata em reais", () => {
    expect(fmt(100000)).toMatch(/1\.000,00/);
  });

  it("formata valor com centavos", () => {
    expect(fmt(123450)).toMatch(/1\.234,50/);
  });

  it("inclui símbolo R$", () => {
    expect(fmt(100)).toContain("R$");
  });

  it("fmt é alias de formatCurrency", () => {
    expect(fmt(500)).toBe(formatCurrency(500));
  });

  it("formata zero", () => {
    expect(fmt(0)).toMatch(/0,00/);
  });

  it("um centavo não some nem vira real", () => {
    expect(fmt(1)).toMatch(/0,01/);
    expect(fmt(1999)).toMatch(/19,99/);
  });

  it("formata valor negativo", () => {
    expect(fmt(-200)).toMatch(/-/);
  });
});

describe("formatDate", () => {
  it("converte AAAA-MM-DD para DD/MM/AAAA", () => {
    expect(formatDate("2026-04-25")).toBe("25/04/2026");
  });

  it("retorna string vazia para input vazio", () => {
    expect(formatDate("")).toBe("");
  });

  it("mantém zeros à esquerda", () => {
    expect(formatDate("2026-01-05")).toBe("05/01/2026");
  });
});

describe("formatDateFull", () => {
  it("retorna string vazia para input vazio", () => {
    expect(formatDateFull("")).toBe("");
  });

  it("retorna string não-vazia para data válida", () => {
    const result = formatDateFull("2026-04-25");
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("generateId", () => {
  it("gera string não-vazia", () => {
    expect(generateId().length).toBeGreaterThan(0);
  });

  it("gera ids únicos", () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });
});

describe("getGrowthEmoji", () => {
  it("retorna 🌳 para crescimento alto (≥10%)", () => {
    expect(getGrowthEmoji(10)).toBe("🌳");
    expect(getGrowthEmoji(50)).toBe("🌳");
  });

  it("retorna 🌿 para crescimento positivo (<10%)", () => {
    expect(getGrowthEmoji(5)).toBe("🌿");
    expect(getGrowthEmoji(0)).toBe("🌿");
  });

  it("retorna 🌱 para crescimento negativo", () => {
    expect(getGrowthEmoji(-1)).toBe("🌱");
    expect(getGrowthEmoji(-100)).toBe("🌱");
  });
});

describe("getMonthName", () => {
  it("retorna nome correto para meses válidos", () => {
    expect(getMonthName(0)).toBe("Jan");
    expect(getMonthName(11)).toBe("Dez");
    expect(getMonthName(3)).toBe("Abr");
  });

  it("retorna string vazia para índice inválido", () => {
    expect(getMonthName(12)).toBe("");
    expect(getMonthName(-1)).toBe("");
  });
});
