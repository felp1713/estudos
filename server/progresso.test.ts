import fs from "node:fs/promises";
import path from "node:path";
import { expect, test } from "vitest";
import { carregarAssunto } from "./conteudo";
import { ErroProgressoBloqueado, ErroProgressoInvalido, gravarProgresso } from "./progresso";
import { assuntoCompleto, montarRaiz } from "./teste-util";
import { progressoVazio } from "../shared/schemas";

const CORROMPIDO = '{ "versao": 1, "modu';

test("progresso corrompido bloqueia a gravação", async () => {
  const raiz = await montarRaiz({ ...assuntoCompleto, "rd/progresso.json": CORROMPIDO });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.progressoBloqueado).toBe(true);
  expect(a.progresso).toEqual(progressoVazio());
  expect(a.erros.some((e) => e.arquivo === "progresso.json")).toBe(true);
  await expect(gravarProgresso(raiz, "rd", progressoVazio())).rejects.toBeInstanceOf(ErroProgressoBloqueado);
  expect(await fs.readFile(path.join(raiz, "rd/progresso.json"), "utf-8")).toBe(CORROMPIDO);
});

test("progresso fora do esquema também bloqueia", async () => {
  const raiz = await montarRaiz({ ...assuntoCompleto, "rd/progresso.json": { versao: 2 } });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.progressoBloqueado).toBe(true);
  await expect(gravarProgresso(raiz, "rd", progressoVazio())).rejects.toBeInstanceOf(ErroProgressoBloqueado);
});

test("gravarProgresso grava atômico e relê igual", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  const p = { ...progressoVazio(), modulos: { m1: { concluido: true, concluidoEm: "2026-12-04" } } };
  await gravarProgresso(raiz, "rd", p);
  const a = await carregarAssunto(raiz, "rd");
  expect(a.progresso).toEqual(p);
  const arquivos = await fs.readdir(path.join(raiz, "rd"));
  expect(arquivos.some((f) => f.endsWith(".tmp"))).toBe(false);
});

test("gravarProgresso rejeita progresso inválido sem tocar no arquivo", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  await expect(gravarProgresso(raiz, "rd", { versao: 1 } as never)).rejects.toBeInstanceOf(ErroProgressoInvalido);
  await expect(fs.access(path.join(raiz, "rd/progresso.json"))).rejects.toThrow();
});

test("gravações simultâneas terminam com a última", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  const ps = Array.from({ length: 5 }, (_, i) => ({ ...progressoVazio(), desafios: { d1: { tempoMin: i } } }));
  await Promise.all(ps.map((p) => gravarProgresso(raiz, "rd", p)));
  expect((await carregarAssunto(raiz, "rd")).progresso.desafios.d1.tempoMin).toBe(4);
});
