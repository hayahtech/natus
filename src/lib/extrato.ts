import { lerCentavos, type Centavos } from "./dinheiro";
import { categorizarTransacao, type RegraCategoria } from "./auto-categorizacao";
import type { Transacao } from "@/types/financeiro";

/**
 * Leitura de extrato bancário e fatura de cartão (OFX e CSV), sem servidor:
 * o arquivo é lido no navegador e só os lançamentos sobem para o banco.
 */

export interface LancamentoExtrato {
  /** AAAA-MM-DD */
  data: string;
  descricao: string;
  /** Positivo = entrou dinheiro; negativo = saiu. */
  centavos: Centavos;
  /** Identificador do banco (FITID do OFX), quando houver. */
  idBanco?: string;
}

export interface ResultadoExtrato {
  lancamentos: LancamentoExtrato[];
  /** Linhas que não puderam ser lidas, com o motivo. */
  avisos: string[];
}

/** Bytes do arquivo → texto. Bancos brasileiros ainda mandam OFX/CSV em Windows-1252. */
export function decodificar(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function semAcento(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/** "20261114120000[-3:BRT]" | "14/11/2026" | "14/11/26" | "2026-11-14T…" → "2026-11-14" */
export function lerData(texto: string): string | null {
  const s = texto.trim();
  let a: string, m: string, d: string;
  let r = /^(\d{4})(\d{2})(\d{2})/.exec(s);
  if (r) [, a, m, d] = r;
  else if ((r = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) [, a, m, d] = r;
  else if ((r = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/.exec(s))) {
    [, d, m, a] = r;
    if (a.length === 2) a = `20${a}`;
  } else return null;

  const ano = Number(a), mes = Number(m), dia = Number(d);
  const conferida = new Date(Date.UTC(ano, mes - 1, dia));
  if (conferida.getUTCFullYear() !== ano || conferida.getUTCMonth() !== mes - 1 || conferida.getUTCDate() !== dia) {
    return null;
  }
  return `${a}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

// ── OFX ───────────────────────────────────────────────────────────────────────

function campoOFX(bloco: string, tag: string): string | null {
  const r = new RegExp(`<${tag}>([^<\\r\\n]*)`, "i").exec(bloco);
  return r ? r[1].trim() : null;
}

export function lerOFX(texto: string): ResultadoExtrato {
  const lancamentos: LancamentoExtrato[] = [];
  const avisos: string[] = [];
  const blocos = texto.split(/<STMTTRN>/i).slice(1);

  if (!blocos.length) {
    return { lancamentos, avisos: ["O arquivo não tem lançamentos (nenhum bloco STMTTRN)."] };
  }

  blocos.forEach((bruto, i) => {
    const bloco = bruto.split(/<\/STMTTRN>/i)[0];
    const data = lerData(campoOFX(bloco, "DTPOSTED") ?? "");
    const centavos = lerCentavos(campoOFX(bloco, "TRNAMT"));
    const descricao = (campoOFX(bloco, "MEMO") || campoOFX(bloco, "NAME") || "").replace(/\s+/g, " ").trim();

    if (!data) { avisos.push(`Lançamento ${i + 1}: data não reconhecida.`); return; }
    if (centavos === null) { avisos.push(`Lançamento ${i + 1}: valor não reconhecido.`); return; }
    if (centavos === 0) return;

    lancamentos.push({
      data,
      descricao: descricao || "Sem descrição",
      centavos,
      idBanco: campoOFX(bloco, "FITID") ?? undefined,
    });
  });

  return { lancamentos, avisos };
}

// ── CSV ───────────────────────────────────────────────────────────────────────

function detectarSeparador(linha: string): string {
  const candidatos = [";", "\t", ","];
  let melhor = ",";
  let maior = 0;
  for (const c of candidatos) {
    const n = linha.split(c).length - 1;
    if (n > maior) { maior = n; melhor = c; }
  }
  return melhor;
}

/** Quebra uma linha de CSV respeitando aspas. */
export function quebrarLinhaCSV(linha: string, sep: string): string[] {
  const campos: string[] = [];
  let atual = "";
  let entreAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (entreAspas) {
      if (ch === '"' && linha[i + 1] === '"') { atual += '"'; i++; }
      else if (ch === '"') entreAspas = false;
      else atual += ch;
    } else if (ch === '"') entreAspas = true;
    else if (ch === sep) { campos.push(atual); atual = ""; }
    else atual += ch;
  }
  campos.push(atual);
  return campos.map((c) => c.trim());
}

const COLUNAS = {
  data: ["data", "date", "data lancamento", "data do lancamento", "data movimento", "data da compra", "dt"],
  descricao: ["descricao", "historico", "title", "description", "lancamento", "estabelecimento", "memo", "detalhes", "titulo"],
  valor: ["valor", "amount", "valor (r$)", "valor r$", "quantia"],
  credito: ["credito", "entrada", "credito (r$)", "entradas"],
  debito: ["debito", "saida", "debito (r$)", "saidas"],
} as const;

function acharColuna(cabecalho: string[], nomes: readonly string[]): number {
  return cabecalho.findIndex((c) => nomes.includes(c));
}

export function lerCSV(texto: string): ResultadoExtrato {
  const lancamentos: LancamentoExtrato[] = [];
  const avisos: string[] = [];
  // 0xFEFF = marca de ordem de bytes (BOM) que o Excel põe no início do CSV.
  const semBom = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
  const linhas = semBom.split(/\r?\n/).filter((l) => l.trim());

  if (linhas.length < 2) return { lancamentos, avisos: ["O arquivo está vazio."] };

  // Alguns bancos põem linhas de título antes do cabeçalho: procura nas 15 primeiras.
  let iCab = -1;
  let sep = ",";
  let col = { data: -1, descricao: -1, valor: -1, credito: -1, debito: -1 };
  for (let i = 0; i < Math.min(linhas.length, 15); i++) {
    const s = detectarSeparador(linhas[i]);
    const cab = quebrarLinhaCSV(linhas[i], s).map(semAcento);
    const c = {
      data: acharColuna(cab, COLUNAS.data),
      descricao: acharColuna(cab, COLUNAS.descricao),
      valor: acharColuna(cab, COLUNAS.valor),
      credito: acharColuna(cab, COLUNAS.credito),
      debito: acharColuna(cab, COLUNAS.debito),
    };
    if (c.data >= 0 && c.descricao >= 0 && (c.valor >= 0 || c.credito >= 0 || c.debito >= 0)) {
      iCab = i; sep = s; col = c;
      break;
    }
  }

  if (iCab < 0) {
    return {
      lancamentos,
      avisos: ["Não reconheci as colunas. O arquivo precisa ter data, descrição e valor (ou crédito e débito) no cabeçalho."],
    };
  }

  for (let i = iCab + 1; i < linhas.length; i++) {
    const campos = quebrarLinhaCSV(linhas[i], sep);
    const n = i + 1;
    const data = lerData(campos[col.data] ?? "");
    if (!data) { avisos.push(`Linha ${n}: data não reconhecida.`); continue; }

    let centavos: Centavos | null;
    if (col.valor >= 0) {
      centavos = lerCentavos(campos[col.valor]);
    } else {
      const credito = lerCentavos(campos[col.credito] ?? "") ?? 0;
      const debito = lerCentavos(campos[col.debito] ?? "") ?? 0;
      centavos = Math.abs(credito) - Math.abs(debito);
    }
    if (centavos === null) { avisos.push(`Linha ${n}: valor não reconhecido.`); continue; }
    if (centavos === 0) continue;

    lancamentos.push({
      data,
      descricao: (campos[col.descricao] ?? "").replace(/\s+/g, " ").trim() || "Sem descrição",
      centavos,
    });
  }

  return { lancamentos, avisos };
}

/** Escolhe o leitor pelo nome do arquivo. Formato não suportado devolve aviso, nunca lança. */
export function lerExtrato(nomeArquivo: string, texto: string): ResultadoExtrato {
  const ext = nomeArquivo.split(".").pop()?.toLowerCase();
  if (ext === "ofx" || ext === "qfx") return lerOFX(texto);
  if (ext === "csv" || ext === "txt") return lerCSV(texto);
  return { lancamentos: [], avisos: [`Formato .${ext ?? "?"} não é lido. Use OFX ou CSV.`] };
}

// ── Lançamentos → transações ──────────────────────────────────────────────────

export interface OpcoesImportacao {
  /** Nome da conta do Natus que recebe os lançamentos. */
  conta: string;
  /** Fatura de cartão: o arquivo lista compras como valor positivo. */
  fatura: boolean;
  regras: RegraCategoria[];
  pessoaId?: string | null;
}

const LIMITE_DESCRICAO = 100; // check do banco em natus_transacoes.descricao

export function paraTransacoes(
  lancamentos: LancamentoExtrato[],
  { conta, fatura, regras, pessoaId = null }: OpcoesImportacao,
): Array<Omit<Transacao, "id">> {
  return lancamentos.map((l) => {
    const centavos = fatura ? -l.centavos : l.centavos;
    const descricao = l.descricao.slice(0, LIMITE_DESCRICAO);
    const sugerida = categorizarTransacao({ descricao, conta }, regras);
    return {
      data: l.data,
      descricao,
      categoria: sugerida?.categoria ?? "Outros",
      conta,
      tipo: centavos > 0 ? "receita" : "despesa",
      valor: Math.abs(centavos),
      status: "confirmada",
      pessoaId,
    };
  });
}

type ChaveavelTx = Pick<Transacao, "data" | "valor" | "tipo" | "descricao" | "conta">;

/** Dois lançamentos são o mesmo quando batem conta, data, tipo, valor e descrição. */
export function chaveLancamento(t: ChaveavelTx): string {
  return [t.conta, t.data, t.tipo, t.valor, semAcento(t.descricao).replace(/\s+/g, " ")].join("|");
}

/**
 * Separa o que já existe no Natus do que é novo. Repetição DENTRO do arquivo é legítima
 * (dois cafés iguais no mesmo dia): só é descartada a quantidade que já existia.
 */
export function separarDuplicadas<T extends ChaveavelTx>(
  novas: T[],
  existentes: ChaveavelTx[],
): { importar: T[]; repetidas: T[] } {
  const saldo = new Map<string, number>();
  existentes.forEach((e) => {
    const k = chaveLancamento(e);
    saldo.set(k, (saldo.get(k) ?? 0) + 1);
  });

  const importar: T[] = [];
  const repetidas: T[] = [];
  novas.forEach((n) => {
    const k = chaveLancamento(n);
    const restam = saldo.get(k) ?? 0;
    if (restam > 0) { saldo.set(k, restam - 1); repetidas.push(n); }
    else importar.push(n);
  });
  return { importar, repetidas };
}
