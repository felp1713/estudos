const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function partes(data: string) {
  const [a, m, d] = data.slice(0, 10).split("-").map(Number);
  return { a, m, d, utc: Date.UTC(a, m - 1, d) };
}

/** "2026-12-10" → "10/12" */
export function dataCurta(data: string): string {
  const { m, d } = partes(data);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

/** "2026-12-10" → "10 de dez" */
export function dataExtenso(data: string): string {
  const { m, d } = partes(data);
  return `${d} de ${MESES[m - 1]}`;
}

export function diaSemana(data: string): string {
  return DIAS_SEMANA[new Date(partes(data).utc).getUTCDay()];
}

export function diaDoMes(data: string): number {
  return partes(data).d;
}

/** Dias de `de` até `ate` (pode ser negativo). */
export function diasEntre(de: string, ate: string): number {
  return Math.round((partes(ate).utc - partes(de).utc) / 86_400_000);
}

/** "2026-12-04T21:10:00" → "04/12 às 21:10" */
export function dataHora(em: string): string {
  const hora = em.length >= 16 ? em.slice(11, 16) : "";
  return hora ? `${dataCurta(em)} às ${hora}` : dataCurta(em);
}

export function quandoRelativo(hoje: string, data: string): string {
  const n = diasEntre(hoje, data);
  if (n <= 0) return "hoje";
  if (n === 1) return "amanhã";
  return `em ${n} dias (${dataCurta(data)})`;
}

export function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`;
}
