import { expect, test } from "vitest";
import { alternarModulo, atualizarDesafio, registrarResposta, registrarTentativaQuiz } from "./progresso";
import { progressoVazio } from "../../shared/schemas";
import { agendar } from "../../shared/revisao";

const H = "2026-12-04";

test("registrarResposta não muta a entrada e grava conforme o agendar", () => {
  const p = progressoVazio();
  const copia = structuredClone(p);
  const novo = registrarResposta(p, "q:x", "quiz", false, H);
  expect(p).toEqual(copia);
  expect(novo).not.toBe(p);
  expect(novo.revisao["q:x"]).toEqual(agendar(null, "quiz", false, H));
});

test("registrarResposta com acerto no quiz para item novo não cria a chave", () => {
  const novo = registrarResposta(progressoVazio(), "q:x", "quiz", true, H);
  expect("q:x" in novo.revisao).toBe(false);
});

test("registrarResposta em item existente aplica a regra da revisão", () => {
  const p = registrarResposta(progressoVazio(), "c:a", "cartoes", true, H);
  const r = registrarResposta(p, "c:a", "revisao", true, "2026-12-07");
  expect(r.revisao["c:a"].etapa).toBe(2);
  expect(p.revisao["c:a"].etapa).toBe(1);
});

test("alternarModulo marca e desmarca", () => {
  const p1 = alternarModulo(progressoVazio(), "m1", H);
  expect(p1.modulos.m1).toEqual({ concluido: true, concluidoEm: H });
  const p2 = alternarModulo(p1, "m1", H);
  expect(p2.modulos.m1.concluido).toBe(false);
  expect(p1.modulos.m1.concluido).toBe(true);
});

test("registrarTentativaQuiz acrescenta a tentativa", () => {
  const resp = { q1: { resposta: "a", acertou: true } };
  const p1 = registrarTentativaQuiz(progressoVazio(), "rodada-1", resp, "2026-12-04T21:10:00");
  const p2 = registrarTentativaQuiz(p1, "rodada-1", resp, "2026-12-05T10:00:00");
  expect(p1.quizzes["rodada-1"].tentativas).toHaveLength(1);
  expect(p2.quizzes["rodada-1"].tentativas).toHaveLength(2);
  expect(p2.quizzes["rodada-1"].tentativas[1]).toEqual({ em: "2026-12-05T10:00:00", respostas: resp });
});

test("atualizarDesafio mescla o patch", () => {
  const p1 = atualizarDesafio(progressoVazio(), "d1", { status: "tentando" });
  const p2 = atualizarDesafio(p1, "d1", { tempoMin: 5 });
  expect(p2.desafios.d1).toEqual({ status: "tentando", tempoMin: 5 });
  expect(p1.desafios.d1).toEqual({ status: "tentando" });
});
