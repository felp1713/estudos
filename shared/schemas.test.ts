import { expect, test } from "vitest";
import {
  AssuntoSchema,
  DesafiosSchema,
  ProgressoSchema,
  QuizSchema,
  idsDuplicados,
  progressoVazio,
} from "./schemas";

const questaoBase = { id: "q1", enunciadoMd: "?", respostaMd: "a", explicacaoMd: "e" };

test("assunto mínimo é válido", () => {
  expect(AssuntoSchema.safeParse({ titulo: "X", objetivo: "Y" }).success).toBe(true);
});

test("múltipla sem opções é inválida e aponta o caminho", () => {
  const r = QuizSchema.safeParse({ titulo: "R1", questoes: [{ ...questaoBase, tipo: "multipla" }] });
  expect(r.success).toBe(false);
  expect(r.error!.issues[0].path).toEqual(["questoes", 0, "opcoes"]);
});

test("múltipla válida passa", () => {
  const r = QuizSchema.safeParse({
    titulo: "R1",
    questoes: [{ ...questaoBase, tipo: "multipla", opcoes: ["a", "b"], correta: 1 }],
  });
  expect(r.success).toBe(true);
});

test("correta fora do intervalo é inválida", () => {
  const r = QuizSchema.safeParse({
    titulo: "R1",
    questoes: [{ ...questaoBase, tipo: "multipla", opcoes: ["a", "b"], correta: 2 }],
  });
  expect(r.success).toBe(false);
  expect(r.error!.issues[0].path).toEqual(["questoes", 0, "correta"]);
});

test("aberta não precisa de opções", () => {
  expect(QuizSchema.safeParse({ titulo: "R1", questoes: [{ ...questaoBase, tipo: "aberta" }] }).success).toBe(true);
});

test("idsDuplicados", () => {
  expect(idsDuplicados(["a", "b", "a"])).toEqual(["a"]);
  expect(idsDuplicados(["a", "b"])).toEqual([]);
});

test("progressoVazio passa no esquema", () => {
  expect(progressoVazio()).toEqual({ versao: 1, modulos: {}, quizzes: {}, revisao: {}, desafios: {} });
  expect(ProgressoSchema.safeParse(progressoVazio()).success).toBe(true);
});

test("dificuldade inválida no desafio", () => {
  const d = { id: "d1", titulo: "D", dificuldade: "media", enunciadoMd: "x" };
  expect(DesafiosSchema.safeParse({ desafios: [d] }).success).toBe(false);
  expect(DesafiosSchema.safeParse({ desafios: [{ ...d, dificuldade: "medio" }] }).success).toBe(true);
});

test("desafio com IDE exige linguagem e testesCodigo juntos", () => {
  const base = { id: "d1", titulo: "D", dificuldade: "facil" as const, enunciadoMd: "x" };
  expect(DesafiosSchema.safeParse({ desafios: [{ ...base, linguagem: "ruby" }] }).success).toBe(false);
  expect(
    DesafiosSchema.safeParse({
      desafios: [{ ...base, linguagem: "ruby", codigoInicial: "def f; end", testesCodigo: "assert true" }],
    }).success,
  ).toBe(true);
});
