/**
 * Traduz erro técnico (Postgres, rede, sessão) para uma frase que o usuário entende.
 * O texto original vai para o console, nunca para a tela.
 */

function textoBruto(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "";
}

const TRADUCOES: Array<[RegExp, string]> = [
  [/failed to fetch|networkerror|load failed|network request failed/i, "Sem conexão com o servidor. Confira a internet e tente de novo."],
  [/jwt expired|invalid jwt|refresh token|not authenticated|n[ãa]o autenticado/i, "Sua sessão expirou. Entre de novo."],
  [/permission denied|row-level security|violates row-level/i, "Você não tem acesso a esses dados. Entre de novo; se continuar, avise o suporte."],
  [/rate limit|limite de \d+ lan[çc]amentos/i, "Muitas ações em sequência. Aguarde um minuto e tente de novo."],
  [/duplicate key|already exists/i, "Esse item já existe."],
  [/violates foreign key/i, "Esse item está em uso por outro registro e não pode ser alterado assim."],
  [/violates check constraint|value too long|invalid input/i, "Algum campo tem valor fora do permitido. Revise e tente de novo."],
  [/violates not-null/i, "Falta preencher um campo obrigatório."],
  [/timeout|timed out/i, "O servidor demorou para responder. Tente de novo."],
];

/** Parece mensagem escrita para gente (português, sem jargão de banco)? */
function jaEhAmigavel(msg: string): boolean {
  return /[áàâãéêíóôõúç]/i.test(msg) && !/\b(relation|column|constraint|schema|null value|syntax)\b/i.test(msg);
}

export function mensagemAmigavel(error: unknown, padrao = "Algo deu errado. Tente de novo."): string {
  const bruto = textoBruto(error).trim();
  if (!bruto) return padrao;
  for (const [padraoTecnico, frase] of TRADUCOES) {
    if (padraoTecnico.test(bruto)) return frase;
  }
  return jaEhAmigavel(bruto) ? bruto : padrao;
}
