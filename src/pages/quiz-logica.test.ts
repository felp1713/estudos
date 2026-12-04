import { expect, test } from "vitest";
import { corrigirMultipla, resumoTentativa } from "./quiz-logica";
import type { Questao } from "../../shared/schemas";

const multipla: Questao = {
  id: "q1",
  tipo: "multipla",
  enunciadoMd: "?",
  opcoes: ["a", "b", "c"],
  correta: 1,
  respostaMd: "b",
  explicacaoMd: "e",
};

test("corrigirMultipla: índice certo → true", () => {
  expect(corrigirMultipla(multipla, 1)).toBe(true);
});

test("corrigirMultipla: índice errado → false", () => {
  expect(corrigirMultipla(multipla, 0)).toBe(false);
  expect(corrigirMultipla(multipla, 2)).toBe(false);
});

test("corrigirMultipla: questão aberta nunca é corrigida automaticamente", () => {
  expect(corrigirMultipla({ ...multipla, tipo: "aberta", correta: undefined }, 0)).toBe(false);
});

test("resumoTentativa conta acertos e lista as erradas na ordem", () => {
  const r = resumoTentativa({
    q1: { resposta: "b", acertou: true },
    q2: { resposta: "x", acertou: false },
    q3: { resposta: "y", acertou: false },
  });
  expect(r).toEqual({ total: 3, acertos: 1, erradas: ["q2", "q3"] });
});

test("resumoTentativa vazio", () => {
  expect(resumoTentativa({})).toEqual({ total: 0, acertos: 0, erradas: [] });
});
