import type { Assunto, Cartao, Desafio, MaterialRef, Progresso, Quiz, TermoGlossario, Trilha } from "./schemas";

export type ErroValidacao = { arquivo: string; caminho: string; mensagem: string };

export type AssuntoCarregado = {
  slug: string;
  assunto: Assunto | null;
  trilha?: Trilha;
  materiais: MaterialRef[];
  /** chave = nome do arquivo em quizzes/ sem ".json" */
  quizzes: Record<string, Quiz>;
  flashcards?: Cartao[];
  desafios?: Desafio[];
  glossario?: TermoGlossario[];
  progresso: Progresso;
  progressoBloqueado: boolean;
  erros: ErroValidacao[];
};

export type ResumoAssunto = {
  slug: string;
  titulo: string;
  objetivo: string;
  percentualTrilha: number;
  vencidosHoje: number;
  erros: number;
};

export type CasoTesteResultado = {
  nome: string;
  passou: boolean;
  mensagem?: string;
};

export type ResultadoExecucao = {
  status: "ok" | "falha" | "erro" | "timeout";
  tempoMs: number;
  stdout: string;
  stderr: string;
  erro?: string;
  testes: CasoTesteResultado[];
};

/** Todas as chaves de revisão (q:<id> e c:<id>) que existem no conteúdo atual. */
export function idsRevisaveis(a: AssuntoCarregado): Set<string> {
  const ids = new Set<string>();
  for (const quiz of Object.values(a.quizzes)) for (const q of quiz.questoes) ids.add(`q:${q.id}`);
  for (const c of a.flashcards ?? []) ids.add(`c:${c.id}`);
  return ids;
}

/** Percentual (0–100, inteiro) de módulos existentes concluídos. */
export function percentualTrilha(a: Pick<AssuntoCarregado, "trilha" | "progresso">): number {
  const modulos = a.trilha?.modulos ?? [];
  if (modulos.length === 0) return 0;
  const feitos = modulos.filter((m) => a.progresso.modulos[m.id]?.concluido).length;
  return Math.round((feitos / modulos.length) * 100);
}
