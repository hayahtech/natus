/** Formata número como moeda BRL. Use em todos os arquivos ao invés de definir fmt() localmente. */
export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
