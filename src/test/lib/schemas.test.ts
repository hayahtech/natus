import { describe, it, expect } from "vitest";
import { transacaoSchema, contaSchema, metaSchema, loginSchema, signUpSchema } from "@/lib/schemas";

describe("transacaoSchema", () => {
  const valido = {
    descricao: "Supermercado",
    valor: 25050,
    data: "2026-04-25",
    categoria: "Alimentação" as const,
    conta: "Nubank CC",
    tipo: "despesa" as const,
  };

  it("aceita transação válida", () => {
    expect(transacaoSchema.safeParse(valido).success).toBe(true);
  });

  it("rejeita descrição muito curta", () => {
    const r = transacaoSchema.safeParse({ ...valido, descricao: "A" });
    expect(r.success).toBe(false);
  });

  it("rejeita valor quebrado: dinheiro é centavo inteiro", () => {
    const r = transacaoSchema.safeParse({ ...valido, valor: 250.5 });
    expect(r.success).toBe(false);
  });

  it("rejeita valor negativo", () => {
    const r = transacaoSchema.safeParse({ ...valido, valor: -10 });
    expect(r.success).toBe(false);
  });

  it("rejeita data com formato inválido", () => {
    const r = transacaoSchema.safeParse({ ...valido, data: "25/04/2026" });
    expect(r.success).toBe(false);
  });

  it("aceita transação com observação opcional", () => {
    const r = transacaoSchema.safeParse({ ...valido, observacao: "Compra do mês" });
    expect(r.success).toBe(true);
  });
});

describe("contaSchema", () => {
  const valido = {
    banco: "Nubank",
    nome: "Conta corrente",
    tipo: "corrente" as const,
    saldo: 1500,
    ativa: true,
  };

  it("aceita conta válida", () => {
    expect(contaSchema.safeParse(valido).success).toBe(true);
  });

  it("usa saldo padrão 0 se omitido", () => {
    const r = contaSchema.safeParse({ ...valido, saldo: undefined });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.saldo).toBe(0);
  });

  it("rejeita nome vazio", () => {
    const r = contaSchema.safeParse({ ...valido, nome: "" });
    expect(r.success).toBe(false);
  });
});

describe("metaSchema", () => {
  const valido = {
    nome: "Reserva de Emergência",
    emoji: "🎯",
    categoria: "Reserva",
    valorAlvo: 20000,
    valorAtual: 5000,
    dataAlvo: "2027-12-31",
    prioridade: "alta" as const,
    instrumento: "CDB",
    aporteMensal: 500,
  };

  it("aceita meta válida", () => {
    expect(metaSchema.safeParse(valido).success).toBe(true);
  });

  it("rejeita valor alvo negativo", () => {
    const r = metaSchema.safeParse({ ...valido, valorAlvo: -1 });
    expect(r.success).toBe(false);
  });

  it("rejeita data inválida", () => {
    const r = metaSchema.safeParse({ ...valido, dataAlvo: "31/12/2027" });
    expect(r.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("aceita credenciais válidas", () => {
    expect(loginSchema.safeParse({ email: "user@example.com", password: "123456" }).success).toBe(true);
  });

  it("rejeita e-mail inválido", () => {
    expect(loginSchema.safeParse({ email: "nao-e-email", password: "123456" }).success).toBe(false);
  });

  it("rejeita senha muito curta", () => {
    expect(loginSchema.safeParse({ email: "user@example.com", password: "123" }).success).toBe(false);
  });
});

describe("signUpSchema", () => {
  const valido = {
    email: "user@example.com",
    password: "senha123",
    passwordConfirm: "senha123",
    nome: "João Silva",
  };

  it("aceita cadastro válido", () => {
    expect(signUpSchema.safeParse(valido).success).toBe(true);
  });

  it("rejeita quando senhas não conferem", () => {
    const r = signUpSchema.safeParse({ ...valido, passwordConfirm: "diferente" });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some(e => e.path.includes("passwordConfirm"))).toBe(true);
    }
  });
});
