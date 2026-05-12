import { describe, it, expect } from "vitest";
import {
  isValidCPF, isValidCNPJ, isValidDocument,
  formatCPF, formatCNPJ, maskCpf, maskCnpj,
} from "@/lib/validators";

describe("isValidCPF", () => {
  it("aceita CPF válido", () => {
    expect(isValidCPF("529.982.247-25")).toBe(true);
    expect(isValidCPF("52998224725")).toBe(true);
  });

  it("rejeita CPF com todos dígitos iguais", () => {
    expect(isValidCPF("111.111.111-11")).toBe(false);
    expect(isValidCPF("00000000000")).toBe(false);
  });

  it("rejeita CPF com dígito verificador errado", () => {
    expect(isValidCPF("529.982.247-26")).toBe(false);
  });

  it("rejeita CPF com menos de 11 dígitos", () => {
    expect(isValidCPF("1234567890")).toBe(false);
  });

  it("rejeita string vazia", () => {
    expect(isValidCPF("")).toBe(false);
  });
});

describe("isValidCNPJ", () => {
  it("aceita CNPJ numérico válido", () => {
    expect(isValidCNPJ("11.222.333/0001-81")).toBe(true);
    expect(isValidCNPJ("11222333000181")).toBe(true);
  });

  it("rejeita CNPJ com todos dígitos iguais", () => {
    expect(isValidCNPJ("00000000000000")).toBe(false);
    expect(isValidCNPJ("11111111111111")).toBe(false);
  });

  it("rejeita CNPJ com comprimento errado", () => {
    expect(isValidCNPJ("1234567890")).toBe(false);
  });

  it("rejeita string vazia", () => {
    expect(isValidCNPJ("")).toBe(false);
  });
});

describe("isValidDocument", () => {
  it("detecta e valida CPF (11 dígitos)", () => {
    expect(isValidDocument("529.982.247-25")).toBe(true);
  });

  it("detecta e valida CNPJ (14 dígitos)", () => {
    expect(isValidDocument("11.222.333/0001-81")).toBe(true);
  });

  it("rejeita documento com tamanho ambíguo", () => {
    expect(isValidDocument("123")).toBe(false);
  });
});

describe("formatCPF", () => {
  it("formata CPF no padrão 000.000.000-00", () => {
    expect(formatCPF("52998224725")).toBe("529.982.247-25");
  });
});

describe("formatCNPJ", () => {
  it("formata CNPJ no padrão XX.XXX.XXX/XXXX-XX", () => {
    expect(formatCNPJ("11222333000181")).toBe("11.222.333/0001-81");
  });

  it("retorna o valor original se comprimento incorreto", () => {
    expect(formatCNPJ("123")).toBe("123");
  });
});

describe("maskCpf", () => {
  it("aplica máscara progressiva", () => {
    expect(maskCpf("123")).toBe("123");
    expect(maskCpf("1234567")).toBe("123.456.7");
    expect(maskCpf("12345678901")).toBe("123.456.789-01");
  });

  it("ignora caracteres não-numéricos na entrada", () => {
    expect(maskCpf("abc")).toBe("");
    expect(maskCpf("123abc456")).toBe("123.456");
  });
});

describe("maskCnpj", () => {
  it("aplica máscara progressiva para CNPJ numérico", () => {
    expect(maskCnpj("11")).toBe("11");
    expect(maskCnpj("11222333")).toBe("11.222.333");
    expect(maskCnpj("11222333000181")).toBe("11.222.333/0001-81");
  });
});
