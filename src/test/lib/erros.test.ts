import { describe, expect, it } from "vitest";
import { mensagemAmigavel } from "@/lib/erros";

describe("mensagemAmigavel", () => {
  it.each([
    ["permission denied for table natus_registros", /não tem acesso/],
    ['new row violates row-level security policy for table "natus_contas"', /não tem acesso/],
    ["TypeError: Failed to fetch", /Sem conexão/],
    ["JWT expired", /sessão expirou/],
    ["Rate limit exceeded: max 5 accounts per minute", /Muitas ações/],
    ["Limite de 1000 lançamentos por minuto atingido. Aguarde um minuto e tente de novo.", /Muitas ações/],
    ['duplicate key value violates unique constraint "x"', /já existe/],
    ['new row for relation "natus_transacoes" violates check constraint "natus_transacoes_valor_check"', /fora do permitido/],
    ['null value in column "user_id" violates not-null constraint', /campo obrigatório/],
  ])("traduz %s", (tecnico, esperado) => {
    expect(mensagemAmigavel(new Error(tecnico))).toMatch(esperado);
  });

  it("nunca mostra nome de tabela, coluna ou constraint", () => {
    const msg = mensagemAmigavel(new Error('relation "natus_segredo" does not exist'));
    expect(msg).not.toMatch(/natus_|relation/);
    expect(msg).toBe("Algo deu errado. Tente de novo.");
  });

  it("mantém mensagem que já foi escrita para o usuário", () => {
    expect(mensagemAmigavel(new Error("Regra não encontrada"))).toBe("Regra não encontrada");
    expect(mensagemAmigavel(new Error("200 de 450 lançamentos foram gravados antes do erro: limite atingido"))).toMatch(/200 de 450/);
  });

  it("aceita string, objeto com message e valor vazio", () => {
    expect(mensagemAmigavel("Failed to fetch")).toMatch(/Sem conexão/);
    expect(mensagemAmigavel({ message: "JWT expired" })).toMatch(/sessão/);
    expect(mensagemAmigavel(null)).toBe("Algo deu errado. Tente de novo.");
    expect(mensagemAmigavel(undefined, "Falhou")).toBe("Falhou");
  });
});
