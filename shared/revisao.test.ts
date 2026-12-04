import { describe, expect, test } from "vitest";
import { INTERVALOS, agenda, agendar, hojeLocal, itensVencidos, somarDias } from "./revisao";
import type { EstadoRevisao } from "./schemas";

const H = "2026-12-04";
const est = (etapa: number, proxima = "2026-12-01"): EstadoRevisao => ({
  etapa,
  proxima,
  historico: [{ em: "2026-11-30", acertou: false }],
});

describe("agendar — tabela da spec §6.3", () => {
  test("null + quiz + errou → etapa 0 amanhã", () =>
    expect(agendar(null, "quiz", false, H)).toEqual({
      etapa: 0,
      proxima: "2026-12-05",
      historico: [{ em: H, acertou: false }],
    }));

  test("null + quiz + acertou → não entra na revisão", () => expect(agendar(null, "quiz", true, H)).toBeNull());

  test("null + cartoes + errou → etapa 0 (+1)", () =>
    expect(agendar(null, "cartoes", false, H)).toMatchObject({ etapa: 0, proxima: "2026-12-05" }));
  test("null + revisao + errou → etapa 0 (+1)", () =>
    expect(agendar(null, "revisao", false, H)).toMatchObject({ etapa: 0, proxima: "2026-12-05" }));

  test("cartão acertado no 1º estudo vence em 3 dias", () => {
    const r = agendar(null, "cartoes", true, H)!;
    expect(r.etapa).toBe(1);
    expect(r.proxima).toBe("2026-12-07");
  });
  test("null + revisao + acertou → etapa 1", () =>
    expect(agendar(null, "revisao", true, H)).toMatchObject({ etapa: 1, proxima: "2026-12-07" }));

  test("estado + quiz + errou → volta para etapa 0", () =>
    expect(agendar(est(3), "quiz", false, H)).toMatchObject({ etapa: 0, proxima: "2026-12-05" }));
  test("estado + cartoes + errou → volta para etapa 0", () =>
    expect(agendar(est(2), "cartoes", false, H)).toMatchObject({ etapa: 0, proxima: "2026-12-05" }));

  test("estado + quiz/cartoes + acertou → etapa e proxima iguais, histórico cresce", () => {
    for (const origem of ["quiz", "cartoes"] as const) {
      const r = agendar(est(2, "2026-12-09"), origem, true, H)!;
      expect(r.etapa).toBe(2);
      expect(r.proxima).toBe("2026-12-09");
      expect(r.historico).toEqual([
        { em: "2026-11-30", acertou: false },
        { em: H, acertou: true },
      ]);
    }
  });

  test("estado + revisao + acertou → avança uma etapa", () =>
    expect(agendar(est(1), "revisao", true, H)).toMatchObject({ etapa: 2, proxima: "2026-12-11" }));

  test("revisão na última etapa agenda +30", () =>
    expect(agendar({ etapa: 4, proxima: H, historico: [] }, "revisao", true, H)).toMatchObject({
      etapa: 4,
      proxima: "2027-01-03",
    }));

  test("estado + revisao + errou → etapa 0", () =>
    expect(agendar(est(4), "revisao", false, H)).toMatchObject({ etapa: 0, proxima: "2026-12-05" }));

  test("não muta o estado recebido", () => {
    const e = est(1);
    const copia = structuredClone(e);
    agendar(e, "revisao", true, H);
    expect(e).toEqual(copia);
  });
});

test("INTERVALOS", () => expect([...INTERVALOS]).toEqual([1, 3, 7, 14, 30]));

test("somarDias atravessa o ano", () => expect(somarDias("2026-12-30", 3)).toBe("2027-01-02"));
test("somarDias atravessa fevereiro", () => expect(somarDias("2028-02-28", 1)).toBe("2028-02-29"));

test("hojeLocal usa data local, não UTC", () => {
  // TZ=America/Sao_Paulo no container: 22h do dia 4 local = 01h do dia 5 UTC
  expect(hojeLocal(new Date("2026-12-05T01:00:00Z"))).toBe("2026-12-04");
});

test("itensVencidos ignora ids que sumiram do conteúdo", () => {
  const rev = {
    "q:a": { etapa: 0, proxima: "2026-12-04", historico: [] },
    "q:sumiu": { etapa: 0, proxima: "2026-12-01", historico: [] },
  };
  expect(itensVencidos(rev, new Set(["q:a"]), H)).toEqual(["q:a"]);
});

test("itensVencidos ordena por proxima e exclui futuros", () => {
  const rev = {
    "q:b": { etapa: 0, proxima: "2026-12-04", historico: [] },
    "c:a": { etapa: 0, proxima: "2026-12-02", historico: [] },
    "c:futuro": { etapa: 0, proxima: "2026-12-05", historico: [] },
  };
  expect(itensVencidos(rev, new Set(["q:b", "c:a", "c:futuro"]), H)).toEqual(["c:a", "q:b"]);
});

test("agenda soma atrasados no dia de hoje", () => {
  const rev = {
    "q:a": { etapa: 0, proxima: "2026-12-01", historico: [] },
    "q:b": { etapa: 0, proxima: "2026-12-07", historico: [] },
    "q:sumiu": { etapa: 0, proxima: "2026-12-07", historico: [] },
    "q:longe": { etapa: 0, proxima: "2027-03-01", historico: [] },
  };
  const a = agenda(rev, new Set(["q:a", "q:b", "q:longe"]), H);
  expect(a).toHaveLength(30);
  expect(a[0]).toEqual({ data: H, quantidade: 1 });
  expect(a[3]).toEqual({ data: "2026-12-07", quantidade: 1 });
  expect(a[29].data).toBe("2027-01-02");
  expect(a.reduce((s, d) => s + d.quantidade, 0)).toBe(2);
});
