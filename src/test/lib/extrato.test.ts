import { describe, expect, it } from "vitest";
import {
  chaveLancamento, decodificar, lerCSV, lerData, lerExtrato, lerOFX,
  paraTransacoes, quebrarLinhaCSV, separarDuplicadas,
} from "@/lib/extrato";
import type { RegraCategoria } from "@/lib/auto-categorizacao";

const OFX = `OFXHEADER:100
DATA:OFXSGML
CHARSET:1252

<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261103120000[-3:BRT]
<TRNAMT>-45.90
<FITID>202611030001
<MEMO>PADARIA  DO   ZE
</STMTTRN>
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261105
<TRNAMT>3500,00
<FITID>202611050002
<NAME>SALARIO EMPRESA X
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261399
<TRNAMT>-10.00
<MEMO>DATA RUIM
</STMTTRN>
<STMTTRN>
<DTPOSTED>20261106
<TRNAMT>0.00
<MEMO>ZERADO
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

describe("lerData", () => {
  it.each([
    ["20261114120000[-3:BRT]", "2026-11-14"],
    ["14/11/2026", "2026-11-14"],
    ["4/1/26", "2026-01-04"],
    ["2026-11-14T10:00:00", "2026-11-14"],
    ["14.11.2026", "2026-11-14"],
  ])("lê %s", (texto, esperado) => expect(lerData(texto)).toBe(esperado));

  it.each(["31/02/2026", "20261399", "ontem", ""])("recusa %s", (texto) => {
    expect(lerData(texto)).toBeNull();
  });
});

describe("lerOFX", () => {
  const r = lerOFX(OFX);

  it("lê débito e crédito em centavos, com sinal", () => {
    expect(r.lancamentos).toEqual([
      { data: "2026-11-03", descricao: "PADARIA DO ZE", centavos: -4590, idBanco: "202611030001" },
      { data: "2026-11-05", descricao: "SALARIO EMPRESA X", centavos: 350000, idBanco: "202611050002" },
    ]);
  });

  it("avisa a linha com data inválida e ignora valor zero em silêncio", () => {
    expect(r.avisos).toEqual(["Lançamento 3: data não reconhecida."]);
  });

  it("arquivo sem lançamento devolve aviso, não erro", () => {
    expect(lerOFX("<OFX></OFX>").avisos).toHaveLength(1);
  });
});

describe("lerCSV", () => {
  it("lê CSV brasileiro com ponto e vírgula e valor com vírgula", () => {
    const csv = "Data;Histórico;Valor\n03/11/2026;Mercado;-1.234,56\n05/11/2026;Pix recebido;200,00\n";
    expect(lerCSV(csv).lancamentos).toEqual([
      { data: "2026-11-03", descricao: "Mercado", centavos: -123456 },
      { data: "2026-11-05", descricao: "Pix recebido", centavos: 20000 },
    ]);
  });

  it("lê CSV com vírgula, aspas e valor com ponto (formato Nubank)", () => {
    const csv = 'date,title,amount\n2026-11-03,"Loja, a boa",45.90\n2026-11-04,Uber,12.5\n';
    expect(lerCSV(csv).lancamentos).toEqual([
      { data: "2026-11-03", descricao: "Loja, a boa", centavos: 4590 },
      { data: "2026-11-04", descricao: "Uber", centavos: 1250 },
    ]);
  });

  it("lê colunas separadas de crédito e débito", () => {
    const csv = "Data;Descrição;Crédito;Débito\n03/11/2026;Depósito;500,00;\n04/11/2026;Saque;;150,00\n";
    expect(lerCSV(csv).lancamentos.map((l) => l.centavos)).toEqual([50000, -15000]);
  });

  it("pula linhas de título antes do cabeçalho e BOM", () => {
    const csv = "﻿Extrato de conta corrente\nPeríodo: novembro\nData;Descrição;Valor\n03/11/2026;Luz;-99,90\n";
    expect(lerCSV(csv).lancamentos).toEqual([{ data: "2026-11-03", descricao: "Luz", centavos: -9990 }]);
  });

  it("avisa linha com problema e segue lendo as outras", () => {
    const csv = "Data;Descrição;Valor\nxx;Ruim;10,00\n03/11/2026;Sem valor;abc\n04/11/2026;Boa;1,00\n";
    const r = lerCSV(csv);
    expect(r.lancamentos).toHaveLength(1);
    expect(r.avisos).toEqual(["Linha 2: data não reconhecida.", "Linha 3: valor não reconhecido."]);
  });

  it("explica quando não acha as colunas", () => {
    const r = lerCSV("a;b;c\n1;2;3\n");
    expect(r.lancamentos).toHaveLength(0);
    expect(r.avisos[0]).toMatch(/Não reconheci as colunas/);
  });

  it("quebrarLinhaCSV respeita aspas dobradas", () => {
    expect(quebrarLinhaCSV('a,"b ""c"", d",e', ",")).toEqual(["a", 'b "c", d', "e"]);
  });
});

describe("lerExtrato e decodificar", () => {
  it("escolhe o leitor pela extensão e recusa formato não suportado", () => {
    expect(lerExtrato("x.OFX", OFX).lancamentos).toHaveLength(2);
    expect(lerExtrato("x.pdf", "%PDF").avisos[0]).toMatch(/não é lido/);
  });

  it("cai para Windows-1252 quando o arquivo não é UTF-8", () => {
    const latin1 = new Uint8Array([0x50, 0xe3, 0x6f]); // "Pão" em 1252
    expect(decodificar(latin1.buffer)).toBe("Pão");
    expect(decodificar(new TextEncoder().encode("Pão").buffer as ArrayBuffer)).toBe("Pão");
  });
});

describe("paraTransacoes", () => {
  const regra: RegraCategoria = {
    id: "r1", nome: "Padaria", campo: "descricao", operador: "contém", padrao: "padaria",
    caseSensitive: false, categoriaDestino: "Alimentação", prioridade: 50, ativa: true,
    criadoEm: "2026-01-01", acertos: 0,
  };
  const lancs = lerOFX(OFX).lancamentos;

  it("extrato: negativo vira despesa, positivo vira receita, valor sempre positivo", () => {
    const txs = paraTransacoes(lancs, { conta: "Nubank", fatura: false, regras: [regra] });
    expect(txs[0]).toMatchObject({ tipo: "despesa", valor: 4590, categoria: "Alimentação", conta: "Nubank" });
    expect(txs[1]).toMatchObject({ tipo: "receita", valor: 350000, categoria: "Outros" });
  });

  it("fatura: compra vem positiva no arquivo e vira despesa", () => {
    const [compra] = paraTransacoes([{ data: "2026-11-03", descricao: "Loja", centavos: 4590 }], {
      conta: "Cartão", fatura: true, regras: [],
    });
    expect(compra).toMatchObject({ tipo: "despesa", valor: 4590 });
  });

  it("corta a descrição no limite do banco", () => {
    const [t] = paraTransacoes([{ data: "2026-11-03", descricao: "x".repeat(300), centavos: -1 }], {
      conta: "c", fatura: false, regras: [],
    });
    expect(t.descricao).toHaveLength(100);
  });
});

describe("separarDuplicadas", () => {
  const base = { conta: "Nubank", data: "2026-11-03", tipo: "despesa" as const, valor: 500, descricao: "Café" };

  it("descarta o que já existe, ignorando acento, caixa e espaços", () => {
    const { importar, repetidas } = separarDuplicadas(
      [{ ...base, descricao: "  CAFE " }, { ...base, valor: 501 }],
      [base],
    );
    expect(repetidas).toHaveLength(1);
    expect(importar).toEqual([{ ...base, valor: 501 }]);
  });

  it("mantém repetição legítima dentro do arquivo: só desconta a quantidade que já existia", () => {
    const { importar, repetidas } = separarDuplicadas([base, base, base], [base]);
    expect(repetidas).toHaveLength(1);
    expect(importar).toHaveLength(2);
  });

  it("conta, data, tipo e valor entram na chave", () => {
    expect(chaveLancamento(base)).not.toBe(chaveLancamento({ ...base, conta: "Itaú" }));
    expect(chaveLancamento(base)).not.toBe(chaveLancamento({ ...base, tipo: "receita" }));
  });
});
