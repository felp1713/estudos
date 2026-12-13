import { z } from "zod";

/* Mensagens de erro em pt-BR para os casos mais comuns. */
const mapaErros: z.ZodErrorMap = (issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === "undefined") return { message: "campo obrigatório ausente" };
      return { message: `tipo inválido: esperado ${issue.expected}, recebido ${issue.received}` };
    case z.ZodIssueCode.invalid_enum_value:
      return { message: `valor inválido "${String(issue.received)}"; use um destes: ${issue.options.join(", ")}` };
    case z.ZodIssueCode.invalid_literal:
      return { message: `valor inválido; esperado ${JSON.stringify(issue.expected)}` };
    case z.ZodIssueCode.too_small:
      if (issue.type === "string") return { message: "texto vazio" };
      if (issue.type === "array") return { message: `precisa de pelo menos ${issue.minimum} item(ns)` };
      return { message: `valor menor que ${issue.minimum}` };
    case z.ZodIssueCode.unrecognized_keys:
      return { message: `campo(s) desconhecido(s): ${issue.keys.join(", ")}` };
    case z.ZodIssueCode.invalid_string:
      return { message: "texto em formato inválido" };
    default:
      return { message: ctx.defaultError };
  }
};
z.setErrorMap(mapaErros);

const texto = z.string().min(1);
const id = z.string().min(1);
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "data deve estar no formato AAAA-MM-DD");

/* ---------- assunto.json ---------- */
export const MaterialRefSchema = z.object({ id, titulo: texto, arquivo: texto });

export const AssuntoSchema = z.object({
  titulo: texto,
  objetivo: texto,
  nivel: z.string().optional(),
  prazo: data.optional(),
  tags: z.array(z.string()).optional(),
  materiais: z.array(MaterialRefSchema).optional(),
});

/* ---------- trilha.json ---------- */
export const LicaoSchema = z.object({
  titulo: texto,
  fonte: texto,
  autor: z.string().optional(),
  url: z.string().url("url inválida").optional(),
  duracaoMin: z.number().positive().optional(),
  estimado: z.boolean().optional(),
  porque: z.string().optional(),
  pularSe: z.string().optional(),
  material: z.string().optional(),
});

export const ModuloSchema = z.object({
  id,
  titulo: texto,
  resultado: texto,
  dia: z.number().int().positive().optional(),
  duracaoMin: z.number().positive().optional(),
  licoes: z.array(LicaoSchema).optional(),
  praticaMd: z.string().optional(),
  checkpointMd: z.string().optional(),
});

export const TrilhaSchema = z.object({ modulos: z.array(ModuloSchema) });

/* ---------- quizzes/<id>.json ---------- */
export const QuestaoSchema = z
  .object({
    id,
    tipo: z.enum(["multipla", "aberta"]),
    enunciadoMd: texto,
    opcoes: z.array(texto).optional(),
    correta: z.number().int().optional(),
    respostaMd: texto,
    explicacaoMd: texto,
    revisar: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .superRefine((q, ctx) => {
    if (q.tipo !== "multipla") return;
    if (!q.opcoes || q.opcoes.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["opcoes"],
        message: 'questão "multipla" precisa de "opcoes" com pelo menos 2 itens',
      });
      return;
    }
    if (q.correta === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correta"],
        message: 'questão "multipla" precisa de "correta" (índice da opção, começando em 0)',
      });
    } else if (q.correta < 0 || q.correta >= q.opcoes.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correta"],
        message: `"correta" deve estar entre 0 e ${q.opcoes.length - 1}`,
      });
    }
  });

export const QuizSchema = z.object({
  titulo: texto,
  modulo: z.string().optional(),
  questoes: z.array(QuestaoSchema).min(1),
});

/* ---------- flashcards.json ---------- */
export const CartaoSchema = z.object({
  id,
  frente: texto,
  verso: texto,
  modulo: z.string().optional(),
  tags: z.array(z.string()).optional(),
});
export const FlashcardsSchema = z.object({ cartoes: z.array(CartaoSchema) });

/* ---------- desafios.json ---------- */
export const LinguagemDesafioSchema = z.enum(["ruby", "javascript", "typescript"]);

export const DesafioSchema = z
  .object({
    id,
    titulo: texto,
    dificuldade: z.enum(["facil", "medio", "dificil"]),
    tempoMin: z.number().positive().optional(),
    enunciadoMd: texto,
    exemplosMd: z.string().optional(),
    dicaMd: z.string().optional(),
    solucaoMd: z.string().optional(),
    arquivoLocal: z.string().optional(),
    linguagem: LinguagemDesafioSchema.optional(),
    codigoInicial: z.string().optional(),
    testesCodigo: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    const temAlgum = d.linguagem !== undefined || d.codigoInicial !== undefined || d.testesCodigo !== undefined;
    if (!temAlgum) return;
    if (!d.linguagem) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["linguagem"],
        message: 'desafio com IDE precisa informar "linguagem" (ruby, javascript ou typescript)',
      });
    }
    if (!d.testesCodigo || d.testesCodigo.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["testesCodigo"],
        message: 'desafio com IDE precisa informar "testesCodigo" para validar a solução',
      });
    }
  });
export const DesafiosSchema = z.object({ desafios: z.array(DesafioSchema) });

/* ---------- glossario.json ---------- */
export const TermoGlossarioSchema = z.object({
  id,
  termo: texto,
  apelidos: z.array(texto).optional(),
  categoria: z.string().optional(),
  definicaoMd: texto,
});
export const GlossarioSchema = z.object({ termos: z.array(TermoGlossarioSchema) });

/* ---------- progresso.json ---------- */
export const EstadoRevisaoSchema = z.object({
  etapa: z.number().int().min(0),
  proxima: data,
  historico: z.array(z.object({ em: z.string(), acertou: z.boolean() })),
});

export const StatusDesafioSchema = z.enum(["a-fazer", "tentando", "resolvido"]);

export const ProgressoSchema = z.object({
  versao: z.literal(1),
  modulos: z.record(z.object({ concluido: z.boolean(), concluidoEm: z.string().optional() })),
  quizzes: z.record(
    z.object({
      tentativas: z.array(
        z.object({
          em: z.string(),
          respostas: z.record(z.object({ resposta: z.string(), acertou: z.boolean() })),
        }),
      ),
    }),
  ),
  revisao: z.record(EstadoRevisaoSchema),
  desafios: z.record(
    z.object({
      status: StatusDesafioSchema.optional(),
      tempoMin: z.number().min(0).optional(),
      notasMd: z.string().optional(),
      codigo: z.string().optional(),
    }),
  ),
});

/* ---------- tipos ---------- */
export type Assunto = z.infer<typeof AssuntoSchema>;
export type MaterialRef = z.infer<typeof MaterialRefSchema>;
export type Trilha = z.infer<typeof TrilhaSchema>;
export type Modulo = z.infer<typeof ModuloSchema>;
export type Licao = z.infer<typeof LicaoSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type Questao = z.infer<typeof QuestaoSchema>;
export type Cartao = z.infer<typeof CartaoSchema>;
export type LinguagemDesafio = z.infer<typeof LinguagemDesafioSchema>;
export type Desafio = z.infer<typeof DesafioSchema>;
export type TermoGlossario = z.infer<typeof TermoGlossarioSchema>;
export type Progresso = z.infer<typeof ProgressoSchema>;
export type StatusDesafio = z.infer<typeof StatusDesafioSchema>;
export type EstadoRevisao = { etapa: number; proxima: string; historico: { em: string; acertou: boolean }[] };

export function progressoVazio(): Progresso {
  return { versao: 1, modulos: {}, quizzes: {}, revisao: {}, desafios: {} };
}

/** Devolve cada id que aparece mais de uma vez (uma vez cada, na ordem da 1ª repetição). */
export function idsDuplicados(ids: string[]): string[] {
  const vistos = new Set<string>();
  const dup = new Set<string>();
  for (const i of ids) {
    if (vistos.has(i)) dup.add(i);
    vistos.add(i);
  }
  return [...dup];
}
