/**
 * Formata um valor em CENTAVOS como moeda BRL (1234 → "R$ 12,34").
 * Todo dinheiro do app é inteiro em centavos — ver `@/lib/dinheiro`.
 */
export function formatCurrency(centavos: number): string {
  return (Math.round(centavos) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Centavos → "1.234,56", sem o símbolo (para quando o "R$" é escrito à parte). */
export function fmtNumero(centavos: number): string {
  return (Math.round(centavos) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Como `fmt`, sem os centavos — para eixo de gráfico e número grande (123456 → "R$ 1.235"). */
export function fmtInteiro(centavos: number): string {
  return (Math.round(centavos) / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', maximumFractionDigits: 0,
  });
}

/** Valor compacto para eixo de gráfico (150000000 → "R$ 1,5 mi"). */
export function fmtCompacto(centavos: number): string {
  return (Math.round(centavos) / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1,
  });
}

/** Alias curto — drop-in replacement para o padrão `const fmt = ...` usado nas páginas. */
export const fmt = formatCurrency;

/** Formata string ISO "YYYY-MM-DD" para "DD/MM/YYYY". */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

/** Formata Date ou ISO string para exibição amigável em pt-BR. */
export function formatDateFull(dateStr: string): string {
  if (!dateStr) return '';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(dateStr + 'T12:00:00'));
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

export function getGrowthEmoji(value: number): string {
  if (value >= 10) return '🌳';
  if (value >= 0) return '🌿';
  return '🌱';
}

export function getMonthName(month: number): string {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return months[month] || '';
}

/** Põe só a primeira letra em maiúscula ("novembro de 2026" → "Novembro de 2026"). */
export function capitalizarPrimeira(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
