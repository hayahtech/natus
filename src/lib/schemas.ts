import { z } from "zod";

// Dinheiro nos schemas é inteiro em centavos (ver ./dinheiro). Quantidade e percentual não.

// ── Enums compartilhados ───────────────────────────────────────────────────────

export const CATEGORIAS = [
  "Salário", "Freelance", "Investimentos", "Alimentação", "Moradia",
  "Transporte", "Saúde", "Lazer", "Educação", "Assinaturas", "Roupas",
  "Outros", "Transferência",
] as const;

export const TIPOS_TX = ["receita", "despesa", "transferencia", "operacao_bolsa"] as const;
export const STATUS_TX = ["confirmada", "pendente"] as const;
export const TIPOS_CONTA = ["corrente", "poupanca", "investimento", "cartao"] as const;
export const TIPOS_OPERACAO_BOLSA = ["compra", "venda"] as const;
export const PRIORIDADES_META = ["alta", "media", "baixa"] as const;
export const STATUS_META = ["em_andamento", "concluida", "pausada", "atrasada"] as const;

// ── Transação ─────────────────────────────────────────────────────────────────

export const transacaoSchema = z.object({
  descricao: z.string().min(2, "Mínimo 2 caracteres").max(100, "Máximo 100 caracteres").trim(),
  valor: z.number({ error: "Digite um valor válido" }).int("Valor em centavos inteiros").positive("Valor deve ser positivo"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)"),
  categoria: z.enum(CATEGORIAS, { error: "Selecione uma categoria" }),
  conta: z.string().min(1, "Selecione uma conta"),
  tipo: z.enum(TIPOS_TX, { error: "Selecione o tipo" }),
  status: z.enum(STATUS_TX).default("confirmada"),
  observacao: z.string().max(500).optional(),
});

export type TransacaoForm = z.infer<typeof transacaoSchema>;

// ── Conta ─────────────────────────────────────────────────────────────────────

export const contaSchema = z.object({
  banco: z.string().min(1, "Selecione o banco"),
  nome: z.string().min(2, "Mínimo 2 caracteres").max(50, "Máximo 50 caracteres").trim(),
  tipo: z.enum(TIPOS_CONTA, { error: "Selecione o tipo da conta" }),
  saldo: z.number({ error: "Digite um saldo válido" }).int("Valor em centavos inteiros").default(0),
  ativa: z.boolean().default(true),
});

export type ContaForm = z.infer<typeof contaSchema>;

// ── Meta Financeira ───────────────────────────────────────────────────────────

export const metaSchema = z.object({
  nome: z.string().min(2, "Mínimo 2 caracteres").max(80, "Máximo 80 caracteres").trim(),
  emoji: z.string().min(1, "Selecione um emoji").default("🎯"),
  categoria: z.string().min(1, "Selecione uma categoria"),
  valorAlvo: z.number({ error: "Digite o valor alvo" }).int("Valor em centavos inteiros").positive("Valor deve ser positivo"),
  valorAtual: z.number({ error: "Digite o valor atual" }).int("Valor em centavos inteiros").min(0, "Valor não pode ser negativo").default(0),
  dataAlvo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  prioridade: z.enum(PRIORIDADES_META).default("media"),
  instrumento: z.string().min(1, "Selecione o instrumento de investimento"),
  aporteMensal: z.number({ error: "Digite o aporte mensal" }).int("Valor em centavos inteiros").min(0).default(0),
  observacao: z.string().max(500).optional(),
  cor: z.string().default("#6366f1"),
});

export type MetaForm = z.infer<typeof metaSchema>;

// ── Aporte de Meta ────────────────────────────────────────────────────────────

export const aporteMetaSchema = z.object({
  valor: z.number({ error: "Digite o valor" }).int("Valor em centavos inteiros").positive("Valor deve ser positivo"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  instrumento: z.string().min(1, "Selecione o instrumento"),
  observacao: z.string().max(500).optional(),
});

export type AporteMetaForm = z.infer<typeof aporteMetaSchema>;

// ── Filtro de Transações ───────────────────────────────────────────────────────

export const filtroTransacoesSchema = z.object({
  tipo: z.union([z.enum(TIPOS_TX), z.literal("todas")]).default("todas"),
  busca: z.string().default(""),
  categoria: z.string().nullable().default(null),
  conta: z.string().nullable().default(null),
  status: z.union([z.enum(STATUS_TX), z.literal("todas")]).default("todas"),
  dataInicio: z.string().nullable().default(null),
  dataFim: z.string().nullable().default(null),
  valorMin: z.number().nullable().default(null),
  valorMax: z.number().nullable().default(null),
});

export type FiltroTransacoesForm = z.infer<typeof filtroTransacoesSchema>;

// ── Login / Auth ───────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export type LoginForm = z.infer<typeof loginSchema>;

export const signUpSchema = loginSchema.extend({
  passwordConfirm: z.string().min(6, "Mínimo 6 caracteres"),
  nome: z.string().min(2, "Mínimo 2 caracteres").max(80, "Máximo 80 caracteres"),
}).refine(d => d.password === d.passwordConfirm, {
  message: "Senhas não conferem",
  path: ["passwordConfirm"],
});

export type SignUpForm = z.infer<typeof signUpSchema>;

// ── Nota de Corretagem ────────────────────────────────────────────────────────

export const operacaoBolsaSchema = z.object({
  ativo: z.string().min(4, "Código do ativo inválido").max(6, "Código muito longo").trim(),
  quantidade: z.number({ error: "Digite uma quantidade válida" }).positive("Quantidade deve ser positiva"),
  preco: z.number({ error: "Digite um preço válido" }).int("Valor em centavos inteiros").positive("Preço deve ser positivo"),
  valor: z.number({ error: "Digite o valor total" }).int("Valor em centavos inteiros").positive("Valor deve ser positivo"),
  tipo: z.enum(TIPOS_OPERACAO_BOLSA, { error: "Selecione compra ou venda" }),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)"),
  corretora: z.string().min(1, "Selecione a corretora"),
  taxa: z.number().int("Valor em centavos inteiros").min(0, "Taxa não pode ser negativa").default(0),
  observacao: z.string().max(500).optional(),
});

export type OperacaoBolsaForm = z.infer<typeof operacaoBolsaSchema>;

// ── Import de Nota de Corretagem ──────────────────────────────────────────────

export const notaCorretagemSchema = z.object({
  corretora: z.string().min(1, "Selecione a corretora"),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  operacoes: z.array(operacaoBolsaSchema).min(1, "Adicione pelo menos uma operação"),
  custoTotal: z.number().int("Valor em centavos inteiros").min(0, "Custo não pode ser negativo").default(0),
  observacao: z.string().max(500).optional(),
});

export type NotaCorretagemForm = z.infer<typeof notaCorretagemSchema>;
