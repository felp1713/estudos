import { agendar, type Origem } from "../../shared/revisao";
import type { Progresso, StatusDesafio } from "../../shared/schemas";

/** Mutações imutáveis do progresso: sempre devolvem um objeto novo. */

export function registrarResposta(p: Progresso, chave: string, origem: Origem, acertou: boolean, hoje: string): Progresso {
  const novo = agendar(p.revisao[chave] ?? null, origem, acertou, hoje);
  if (novo === null) return p.revisao[chave] === undefined ? { ...p, revisao: { ...p.revisao } } : p;
  return { ...p, revisao: { ...p.revisao, [chave]: novo } };
}

export function registrarTentativaQuiz(
  p: Progresso,
  quizId: string,
  respostas: Record<string, { resposta: string; acertou: boolean }>,
  em: string,
): Progresso {
  const anteriores = p.quizzes[quizId]?.tentativas ?? [];
  return {
    ...p,
    quizzes: { ...p.quizzes, [quizId]: { tentativas: [...anteriores, { em, respostas }] } },
  };
}

export function alternarModulo(p: Progresso, moduloId: string, hoje: string): Progresso {
  const feito = p.modulos[moduloId]?.concluido ?? false;
  return {
    ...p,
    modulos: { ...p.modulos, [moduloId]: feito ? { concluido: false } : { concluido: true, concluidoEm: hoje } },
  };
}

export function atualizarDesafio(
  p: Progresso,
  desafioId: string,
  patch: Partial<{ status: StatusDesafio; tempoMin: number; notasMd: string; codigo: string }>,
): Progresso {
  return { ...p, desafios: { ...p.desafios, [desafioId]: { ...p.desafios[desafioId], ...patch } } };
}

/** Data e hora local sem fuso, no formato AAAA-MM-DDTHH:MM:SS. */
export function agoraLocal(d: Date = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`;
}
