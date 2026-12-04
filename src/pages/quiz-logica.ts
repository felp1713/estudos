import type { Questao } from "../../shared/schemas";

export type Respostas = Record<string, { resposta: string; acertou: boolean }>;

/** Corrige uma questão de múltipla escolha. Abertas nunca são corrigidas aqui (são autoavaliadas). */
export function corrigirMultipla(q: Questao, indice: number): boolean {
  return q.tipo === "multipla" && q.correta === indice;
}

export function resumoTentativa(respostas: Respostas): { total: number; acertos: number; erradas: string[] } {
  const entradas = Object.entries(respostas);
  return {
    total: entradas.length,
    acertos: entradas.filter(([, r]) => r.acertou).length,
    erradas: entradas.filter(([, r]) => !r.acertou).map(([id]) => id),
  };
}
