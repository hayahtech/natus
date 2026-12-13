import type { Transacao } from "@/types/financeiro";
import type { Conta } from "@/types/financeiro";
import type { MetaFinanceira } from "@/types/financeiro";
import { formatDate } from "./format";
import { centavosParaReais } from "./dinheiro";

/** Centavos → "1234,56" para planilha (sem símbolo, vírgula decimal). */
function reais(centavos: number): string {
  return centavosParaReais(centavos).toFixed(2).replace(".", ",");
}

// ── Utilitários de download ───────────────────────────────────────────────────

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Número puro em formato de planilha ("-150,00"): não é fórmula, não precisa de apóstrofo. */
const NUMERO_PURO = /^-?\d+(,\d+)?$/;

/**
 * Prepara um valor para célula de CSV sem deixar o Excel executar nada.
 * A descrição pode vir do extrato do banco (nome de quem mandou o PIX), então é texto de terceiro.
 * 1. Célula que começa com = + - @ (ou tab/CR antes deles) ganha apóstrofo: vira texto, não fórmula.
 * 2. Aspas sempre que houver separador. O Excel em português separa por ";": sem aspas,
 *    "loja;=HIPERLINK(...)" vira duas células e a segunda é executada.
 */
export function escapeCSV(value: string | number | boolean | null | undefined): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str) && !NUMERO_PURO.test(str)) str = `'${str}`;
  if (/[",;\n\r\t]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCSV(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const header = headers.map(escapeCSV).join(",");
  const body = rows.map(row => row.map(escapeCSV).join(",")).join("\n");
  return `${header}\n${body}`;
}

// ── Exportar Transações ───────────────────────────────────────────────────────

export function exportarTransacoesCSV(transacoes: Transacao[], filename?: string) {
  const headers = ["Data", "Descrição", "Categoria", "Conta", "Tipo", "Valor", "Status"];
  const rows = transacoes.map(t => [
    formatDate(t.data),
    t.descricao,
    t.categoria,
    t.conta,
    t.tipo,
    reais(t.valor),
    t.status,
  ]);
  const csv = rowsToCSV(headers, rows);
  downloadBlob(csv, filename ?? `transacoes_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
}

export function exportarTransacoesJSON(transacoes: Transacao[], filename?: string) {
  const json = JSON.stringify(transacoes, null, 2);
  downloadBlob(json, filename ?? `transacoes_${new Date().toISOString().split("T")[0]}.json`, "application/json");
}

// ── Exportar Contas ───────────────────────────────────────────────────────────

export function exportarContasCSV(contas: Conta[], filename?: string) {
  const headers = ["Banco", "Nome", "Tipo", "Saldo", "Ativa"];
  const rows = contas.map(c => [c.banco, c.nome, c.tipo, reais(c.saldo), c.ativa ? "Sim" : "Não"]);
  const csv = rowsToCSV(headers, rows);
  downloadBlob(csv, filename ?? `contas_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
}

// ── Exportar Metas ────────────────────────────────────────────────────────────

export function exportarMetasCSV(metas: MetaFinanceira[], filename?: string) {
  const headers = ["Nome", "Categoria", "Valor Alvo", "Valor Atual", "Progresso (%)", "Data Alvo", "Prioridade", "Status"];
  const rows = metas.map(m => [
    m.nome,
    m.categoria,
    reais(m.valorAlvo),
    reais(m.valorAtual),
    m.valorAlvo > 0 ? ((m.valorAtual / m.valorAlvo) * 100).toFixed(1) : "0",
    formatDate(m.dataAlvo),
    m.prioridade,
    m.status,
  ]);
  const csv = rowsToCSV(headers, rows);
  downloadBlob(csv, filename ?? `metas_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
}

// ── Relatório Mensal ──────────────────────────────────────────────────────────

export interface RelatorioMensal {
  mes: string;
  transacoes: Transacao[];
  contas: Conta[];
  metas: MetaFinanceira[];
  receitas: number;
  despesas: number;
  saldo: number;
}

export function exportarRelatorioJSON(relatorio: RelatorioMensal, filename?: string) {
  const dados = {
    exportadoEm: new Date().toISOString(),
    ...relatorio,
  };
  const json = JSON.stringify(dados, null, 2);
  downloadBlob(json, filename ?? `relatorio_${relatorio.mes}.json`, "application/json");
}

export function exportarRelatorioCSV(relatorio: RelatorioMensal, filename?: string) {
  const resumo = [
    "RESUMO FINANCEIRO",
    `Mês,${relatorio.mes}`,
    `Receitas,"${reais(relatorio.receitas)}"`,
    `Despesas,"${reais(relatorio.despesas)}"`,
    `Saldo,"${reais(relatorio.saldo)}"`,
    "",
    "TRANSAÇÕES",
  ].join("\n");

  const txHeaders = ["Data", "Descrição", "Categoria", "Conta", "Tipo", "Valor", "Status"];
  const txRows = relatorio.transacoes.map(t => [
    formatDate(t.data), t.descricao, t.categoria, t.conta, t.tipo, reais(t.valor), t.status,
  ]);

  const csvTx = rowsToCSV(txHeaders, txRows);
  downloadBlob(`${resumo}\n${csvTx}`, filename ?? `relatorio_${relatorio.mes}.csv`, "text/csv;charset=utf-8;");
}

// ── Backup completo ───────────────────────────────────────────────────────────

export function exportarBackupCompleto(dados: {
  titular?: { email: string | null; criadoEm: string | null };
  transacoes: Transacao[];
  contas: Conta[];
  metas: MetaFinanceira[];
  /** Itens de natus_registros (investimentos, dívidas, família, regras…), com o tipo de cada um. */
  registros?: Array<{ id: string; tipo: string; dados: unknown }>;
}) {
  const backup = {
    versao: "2.0",
    unidadeMonetaria: "centavos de real (inteiro)",
    exportadoEm: new Date().toISOString(),
    app: "Natus — Gestão Financeira Pessoal",
    ...dados,
  };
  const json = JSON.stringify(backup, null, 2);
  downloadBlob(json, `natus_backup_${new Date().toISOString().split("T")[0]}.json`, "application/json");
}
