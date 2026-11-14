import type { OperacaoBolsaForm } from "./schemas";
import { lerCentavosOuZero } from "./dinheiro";

// Regex para detectar linhas de operação típicas em notas de corretagem
// Exemplo: "PETR4 C 100 45,50 4.550,00"
const OPERACAO_REGEX = /^([A-Z]{4}\d?)\s+([CV])\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)$/;

// Regex para detectar data no formato "01/01/2025" ou "01-01-2025"
const DATA_REGEX = /(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/;

interface ParseResult {
  operacoes: OperacaoBolsaForm[];
  data?: string;
  erros: string[];
}

/** Só para quantidade. Dinheiro (preço, valor, taxa) passa por `lerCentavosOuZero`. */
function normalizarNumero(valor: string): number {
  if (!valor) return 0;
  // Remove espaços e converte separadores brasileiros
  const normalizado = valor.trim().replace(/\./g, "").replace(",", ".");
  return parseFloat(normalizado) || 0;
}

function converterData(dataStr: string): string | null {
  const match = dataStr.match(DATA_REGEX);
  if (!match) return null;

  const [, dia, mes, ano] = match;
  const d = parseInt(dia).toString().padStart(2, "0");
  const m = parseInt(mes).toString().padStart(2, "0");
  const a = ano;

  return `${a}-${m}-${d}`;
}

function extrairDataNota(texto: string): string | null {
  // Procura por datas comuns em notas: "Data da operação: 01/01/2025"
  const patterns = [
    /Data\s+da\s+opera[çc][ãa]o[:\s]+(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})/i,
    /Data[:\s]+(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})/i,
    /(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})/,
  ];

  for (const pattern of patterns) {
    const match = texto.match(pattern);
    if (match) {
      return converterData(match[1]);
    }
  }

  return null;
}

/**
 * Parseia CSV com operações de bolsa
 * Formato esperado: ATIVO,TIPO,QUANTIDADE,PREÇO,VALOR_TOTAL
 */
export function parseCSV(csv: string, corretora: string): ParseResult {
  const linhas = csv.trim().split("\n");
  const operacoes: OperacaoBolsaForm[] = [];
  const erros: string[] = [];
  const data = extrairDataNota(csv);

  // Ignorar cabeçalho (primeira linha)
  const comecaEm = linhas[0]?.toLowerCase().includes("ativo") ? 1 : 0;

  for (let i = comecaEm; i < linhas.length; i++) {
    const linha = linhas[i].trim();
    if (!linha) continue;

    const colunas = linha.split(",").map(c => c.trim());
    if (colunas.length < 5) {
      erros.push(`Linha ${i + 1}: formato inválido (esperado: ATIVO,TIPO,QTD,PREÇO,VALOR)`);
      continue;
    }

    const [ativo, tipo, qtd, preco, valor] = colunas;

    if (!/^[A-Z]{4}\d?$/.test(ativo.toUpperCase())) {
      erros.push(`Linha ${i + 1}: código de ativo inválido`);
      continue;
    }

    const tipoOp = tipo.toUpperCase() === "V" || tipo.toUpperCase() === "VENDA" ? "venda" : "compra";
    const quantidade = normalizarNumero(qtd);
    const priceFloat = lerCentavosOuZero(preco);
    const valueFloat = lerCentavosOuZero(valor);

    if (quantidade <= 0 || priceFloat <= 0) {
      erros.push(`Linha ${i + 1}: quantidade ou preço inválido`);
      continue;
    }

    operacoes.push({
      ativo: ativo.toUpperCase(),
      tipo: tipoOp,
      quantidade,
      preco: priceFloat,
      valor: valueFloat,
      data: data || new Date().toISOString().split("T")[0],
      corretora,
      taxa: 0,
    });
  }

  return { operacoes, data: data ?? undefined, erros };
}

/**
 * Parseia tabela HTML de notas de corretagem (geralmente em PDFs convertidos)
 */
export function parseHTML(html: string, corretora: string): ParseResult {
  const operacoes: OperacaoBolsaForm[] = [];
  const erros: string[] = [];
  const data = extrairDataNota(html);

  // Remove espaços extras e quebras de linha
  const texto = html.replace(/\s+/g, " ");

  // Procura por padrões de linhas de operação
  const linhasMatch = texto.match(/[A-Z]{4}\d?\s+[CV]\s+[\d.,]+\s+[\d.,]+\s+[\d.,]+/g);

  if (!linhasMatch || linhasMatch.length === 0) {
    erros.push("Nenhuma operação encontrada no documento");
    return { operacoes, data: data ?? undefined, erros };
  }

  linhasMatch.forEach((linha, idx) => {
    const partes = linha.split(/\s+/).filter(Boolean);
    if (partes.length >= 5) {
      const [ativo, tipo, qtd, preco, valor] = partes;

      const tipoOp = tipo.toUpperCase() === "V" ? "venda" : "compra";
      const quantidade = normalizarNumero(qtd);
      const priceFloat = lerCentavosOuZero(preco);
      const valueFloat = lerCentavosOuZero(valor);

      if (quantidade > 0 && priceFloat > 0) {
        operacoes.push({
          ativo: ativo.toUpperCase(),
          tipo: tipoOp,
          quantidade,
          preco: priceFloat,
          valor: valueFloat,
          data: data || new Date().toISOString().split("T")[0],
          corretora,
          taxa: 0,
        });
      } else {
        erros.push(`Operação ${idx + 1}: valores inválidos`);
      }
    }
  });

  return { operacoes, data: data ?? undefined, erros };
}

/**
 * Parseia PDF convertido para texto
 * Remove caracteres especiais e extrai operações
 */
export function parsePDFText(text: string, corretora: string): ParseResult {
  // Remove caracteres especiais, mantém números, letras e espaços
  const limpo = text
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return parseHTML(limpo, corretora);
}

/**
 * Identifica se um arquivo contém nota de corretagem
 */
export function ehNotaCorretagem(nomeArquivo: string, preview?: string): boolean {
  const nome = nomeArquivo.toLowerCase();
  const palavrasChave = ["nota", "corretagem", "operação", "bolsa", "b3"];

  const temPalavraChave = palavrasChave.some(p => nome.includes(p));

  if (preview) {
    const previewLower = preview.toLowerCase();
    return temPalavraChave ||
           previewLower.includes("operação") ||
           previewLower.includes("quantidade") ||
           /[A-Z]{4}\d?\s+[CV]\s+\d/.test(preview);
  }

  return temPalavraChave;
}
