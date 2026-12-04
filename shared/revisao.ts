import type { EstadoRevisao, Progresso } from "./schemas";

/** Intervalos em dias por etapa. A etapa 0 vence em 1 dia; da última em diante, +30. */
export const INTERVALOS = [1, 3, 7, 14, 30] as const;
const ULTIMA = INTERVALOS.length - 1;

export type Origem = "quiz" | "cartoes" | "revisao";

/** Soma dias a uma data AAAA-MM-DD sem depender do fuso. */
export function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const t = new Date(Date.UTC(a, m - 1, d + dias));
  return t.toISOString().slice(0, 10);
}

/** Data local (fuso do sistema/navegador) no formato AAAA-MM-DD. */
export function hojeLocal(agora: Date = new Date()): string {
  const a = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, "0");
  const d = String(agora.getDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

function naEtapa(etapa: number, hoje: string, historico: EstadoRevisao["historico"]): EstadoRevisao {
  const e = Math.min(Math.max(etapa, 0), ULTIMA);
  return { etapa: e, proxima: somarDias(hoje, INTERVALOS[e]), historico };
}

/**
 * Aplica as regras da spec §6.3. Devolve o novo estado, ou null quando o item não entra na revisão.
 * Erro em qualquer lugar reagenda para amanhã; só a origem "revisao" promove etapas.
 */
export function agendar(
  atual: EstadoRevisao | null,
  origem: Origem,
  acertou: boolean,
  hoje: string,
): EstadoRevisao | null {
  const historico = [...(atual?.historico ?? []), { em: hoje, acertou }];

  if (!acertou) return naEtapa(0, hoje, historico);

  if (atual === null) {
    if (origem === "quiz") return null;
    return naEtapa(1, hoje, historico);
  }

  if (origem === "revisao") return naEtapa(atual.etapa + 1, hoje, historico);

  return { etapa: atual.etapa, proxima: atual.proxima, historico };
}

/** Chaves vencidas (proxima <= hoje) que ainda existem no conteúdo, ordenadas por proxima. */
export function itensVencidos(revisao: Progresso["revisao"], idsValidos: Set<string>, hoje: string): string[] {
  return Object.entries(revisao)
    .filter(([chave, e]) => idsValidos.has(chave) && e.proxima <= hoje)
    .sort(([ca, a], [cb, b]) => a.proxima.localeCompare(b.proxima) || ca.localeCompare(cb))
    .map(([chave]) => chave);
}

/** Quantidade de itens por dia, de hoje até hoje + dias - 1. Atrasados contam em hoje. */
export function agenda(
  revisao: Progresso["revisao"],
  idsValidos: Set<string>,
  hoje: string,
  dias = 30,
): { data: string; quantidade: number }[] {
  const lista = Array.from({ length: dias }, (_, i) => ({ data: somarDias(hoje, i), quantidade: 0 }));
  const indice = new Map(lista.map((d, i) => [d.data, i]));
  for (const [chave, e] of Object.entries(revisao)) {
    if (!idsValidos.has(chave)) continue;
    const data = e.proxima < hoje ? hoje : e.proxima;
    const i = indice.get(data);
    if (i !== undefined) lista[i].quantidade++;
  }
  return lista;
}
