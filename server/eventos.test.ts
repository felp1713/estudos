import path from "node:path";
import { expect, test } from "vitest";
import { slugDoCaminho } from "./eventos";

const raiz = path.resolve("/app/conteudo");

test("slugDoCaminho devolve o slug de um arquivo de conteúdo", () => {
  expect(slugDoCaminho(raiz, path.join(raiz, "rd/quizzes/r1.json"))).toBe("rd");
  expect(slugDoCaminho(raiz, path.join(raiz, "rd/assunto.json"))).toBe("rd");
});

test("slugDoCaminho ignora progresso.json e temporários", () => {
  expect(slugDoCaminho(raiz, path.join(raiz, "rd/progresso.json"))).toBeNull();
  expect(slugDoCaminho(raiz, path.join(raiz, "rd/progresso.json.tmp"))).toBeNull();
});

test("slugDoCaminho devolve null fora da raiz ou na própria raiz", () => {
  expect(slugDoCaminho(raiz, "/etc/passwd")).toBeNull();
  expect(slugDoCaminho(raiz, path.join(raiz, "..", "outro/x.json"))).toBeNull();
  expect(slugDoCaminho(raiz, path.join(raiz, ".gitkeep"))).toBeNull();
});

test("slugDoCaminho aceita a própria pasta do assunto (criada/removida)", () => {
  expect(slugDoCaminho(raiz, path.join(raiz, "novo"))).toBe("novo");
});
