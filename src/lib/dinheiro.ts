/**
 * Dinheiro no Natus é SEMPRE inteiro em centavos. Nunca float.
 *
 * - Na memória e nos cálculos: `Centavos` (inteiro). R$ 12,34 = 1234.
 * - No banco: colunas `numeric(14,2)` em reais (decimal exato). A conversão acontece só
 *   em `src/api/mappers.ts` (`reaisParaCentavos` / `centavosParaReais`).
 * - Em `natus_registros.dados` (JSON): centavos, como na memória.
 * - Na tela: `fmt(centavos)` de `@/lib/format`.
 * - Do teclado para a memória: `lerCentavos(texto)`.
 *
 * Percentual e taxa não são dinheiro: continuam número comum (ex.: 0.8 = 0,8% ao mês).
 * Toda conta que multiplica dinheiro por taxa termina em `arredondar()`.
 */
export type Centavos = number;

/** Arredonda para centavo inteiro (meio centavo sobe, longe do zero). */
export function arredondar(valor: number): Centavos {
  if (!Number.isFinite(valor)) return 0;
  const r = Math.round(Math.abs(valor));
  return valor < 0 ? -r : r;
}

/** Reais vindos do banco (numeric) ou de fonte externa → centavos. */
export function reaisParaCentavos(reais: number | string | null | undefined): Centavos {
  if (reais === null || reais === undefined || reais === "") return 0;
  const n = typeof reais === "string" ? Number(reais) : reais;
  return arredondar(n * 100);
}

/** Centavos → reais com duas casas, só para gravar em coluna numeric ou exportar. */
export function centavosParaReais(centavos: Centavos): number {
  return Math.round(centavos) / 100;
}

/**
 * Lê um valor digitado ou vindo de arquivo e devolve centavos, sem passar por float.
 * Aceita "1.234,56", "1234,56", "1234.56", "1,234.56", "R$ 12", "-12,5", "(12,50)", "12,50-".
 * Devolve `null` quando o texto não é um valor.
 */
export function lerCentavos(texto: string | number | null | undefined): Centavos | null {
  if (texto === null || texto === undefined) return null;
  if (typeof texto === "number") return Number.isFinite(texto) ? arredondar(texto * 100) : null;

  // \s já cobre o espaço não separável que os bancos usam em "R$ 1.234,56".
  let s = texto.replace(/\s|R\$/g, "");
  if (!s) return null;

  let negativo = false;
  if (/^\(.*\)$/.test(s)) { negativo = true; s = s.slice(1, -1); }
  if (s.endsWith("-")) { negativo = true; s = s.slice(0, -1); }
  if (s.startsWith("-")) { negativo = !negativo; s = s.slice(1); }
  else if (s.startsWith("+")) s = s.slice(1);

  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;

  const ultimaVirgula = s.lastIndexOf(",");
  const ultimoPonto = s.lastIndexOf(".");
  let inteiro = s;
  let fracao = "";

  if (ultimaVirgula >= 0 && ultimoPonto >= 0) {
    // Os dois aparecem: o que vem por último é o separador decimal.
    const pos = Math.max(ultimaVirgula, ultimoPonto);
    inteiro = s.slice(0, pos);
    fracao = s.slice(pos + 1);
  } else if (ultimaVirgula >= 0) {
    // Só vírgula: decimal (padrão brasileiro), salvo "1,234,567".
    if ((s.match(/,/g) ?? []).length === 1) {
      inteiro = s.slice(0, ultimaVirgula);
      fracao = s.slice(ultimaVirgula + 1);
    }
  } else if (ultimoPonto >= 0) {
    // Só ponto: milhar quando forma grupos de três ("1.234" ou "1.234.567"); senão decimal.
    if (!/^\d{1,3}(\.\d{3})+$/.test(s)) {
      inteiro = s.slice(0, ultimoPonto);
      fracao = s.slice(ultimoPonto + 1);
    }
  }

  inteiro = inteiro.replace(/[.,]/g, "");
  if (/[.,]/.test(fracao)) return null;
  if (!inteiro && !fracao) return null;

  // Terceira casa em diante só decide o arredondamento.
  const casas = (fracao + "000").slice(0, 3);
  let centavos = Number(inteiro || "0") * 100 + Number(casas.slice(0, 2));
  if (Number(casas[2]) >= 5) centavos += 1;
  if (!Number.isSafeInteger(centavos)) return null;
  return negativo ? -centavos : centavos;
}

/** Como `lerCentavos`, mas devolve 0 quando o campo está vazio ou inválido (uso em formulário). */
export function lerCentavosOuZero(texto: string | number | null | undefined): Centavos {
  return lerCentavos(texto) ?? 0;
}

/** Centavos → texto para preencher um campo de formulário ("1234,56"). Zero vira vazio. */
export function centavosParaCampo(centavos: Centavos | null | undefined): string {
  if (!centavos) return "";
  const abs = Math.abs(Math.round(centavos));
  const texto = `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}`;
  return centavos < 0 ? `-${texto}` : texto;
}

/** Aplica um percentual (ex.: 15 = 15%) sobre um valor em centavos. */
export function porcentagemDe(centavos: Centavos, percentual: number): Centavos {
  return arredondar((centavos * percentual) / 100);
}

/** Divide um valor em `partes` parcelas inteiras cuja soma é exatamente o total. */
export function dividir(centavos: Centavos, partes: number): Centavos[] {
  if (partes <= 0 || !Number.isInteger(partes)) return [];
  const base = Math.trunc(centavos / partes);
  let resto = centavos - base * partes;
  const passo = resto < 0 ? -1 : 1;
  return Array.from({ length: partes }, () => {
    if (resto !== 0) { resto -= passo; return base + passo; }
    return base;
  });
}

/** Soma uma lista de valores em centavos. */
export function somar(valores: Centavos[]): Centavos {
  return valores.reduce((s, v) => s + v, 0);
}
