import { describe, it, expect } from "vitest";
import { escapeCSV } from "@/lib/export";

describe("escapeCSV — planilha exportada não executa fórmula", () => {
  it("neutraliza célula que começa com = + - @", () => {
    expect(escapeCSV("=1+1")).toBe("'=1+1");
    expect(escapeCSV("+5511999")).toBe("'+5511999");
    expect(escapeCSV("@SOMA(A1)")).toBe("'@SOMA(A1)");
    expect(escapeCSV("-2+3")).toBe("'-2+3");
  });

  it("neutraliza tab e CR antes da fórmula", () => {
    expect(escapeCSV("\t=1+1")).toBe("\"'\t=1+1\"");
    expect(escapeCSV("\r=1+1")).toBe("\"'\r=1+1\"");
  });

  it("põe aspas quando há ponto e vírgula (separador do Excel em português)", () => {
    // Sem aspas, o Excel brasileiro abriria duas células e executaria a segunda
    expect(escapeCSV('PIX loja;=HIPERLINK("http://x";"ok")')).toBe('"PIX loja;=HIPERLINK(""http://x"";""ok"")"');
  });

  it("põe aspas em vírgula, aspas e quebra de linha", () => {
    expect(escapeCSV("a,b")).toBe('"a,b"');
    expect(escapeCSV('diz "oi"')).toBe('"diz ""oi"""');
    expect(escapeCSV("linha1\nlinha2")).toBe('"linha1\nlinha2"');
  });

  it("número negativo puro continua número", () => {
    expect(escapeCSV("-150,00")).toBe('"-150,00"');
    expect(escapeCSV("-150")).toBe("-150");
  });

  it("texto comum e vazio passam iguais", () => {
    expect(escapeCSV("Mercado")).toBe("Mercado");
    expect(escapeCSV(null)).toBe("");
    expect(escapeCSV(undefined)).toBe("");
    expect(escapeCSV(true)).toBe("true");
  });
});
