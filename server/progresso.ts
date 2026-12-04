import fs from "node:fs/promises";
import path from "node:path";
import { ProgressoSchema, type Progresso } from "../shared/schemas";
import { formatarCaminho, slugValido } from "./conteudo";

export class ErroProgressoInvalido extends Error {}
export class ErroProgressoBloqueado extends Error {}
export class ErroAssuntoInexistente extends Error {}

/** Fila por slug: gravações do mesmo assunto acontecem uma de cada vez, na ordem de chegada. */
const filas = new Map<string, Promise<unknown>>();

export function gravarProgresso(raiz: string, slug: string, p: Progresso): Promise<void> {
  const chave = path.resolve(raiz, slug);
  const anterior = filas.get(chave) ?? Promise.resolve();
  const atual = anterior.catch(() => {}).then(() => gravar(raiz, slug, p));
  filas.set(chave, atual);
  atual.finally(() => {
    if (filas.get(chave) === atual) filas.delete(chave);
  }).catch(() => {});
  return atual;
}

async function gravar(raiz: string, slug: string, p: Progresso): Promise<void> {
  if (!slugValido(slug)) throw new ErroAssuntoInexistente(`assunto "${slug}" inválido`);
  const dir = path.join(raiz, slug);
  try {
    await fs.access(path.join(dir, "assunto.json"));
  } catch {
    throw new ErroAssuntoInexistente(`assunto "${slug}" não existe`);
  }

  const r = ProgressoSchema.safeParse(p);
  if (!r.success) {
    const i = r.error.issues[0];
    throw new ErroProgressoInvalido(`progresso inválido em ${formatarCaminho(i.path) || "(raiz)"}: ${i.message}`);
  }

  const destino = path.join(dir, "progresso.json");
  // Nunca sobrescreve um progresso que existe mas está ilegível.
  let atual: string | null = null;
  try {
    atual = await fs.readFile(destino, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  if (atual !== null) {
    let ok = false;
    try {
      ok = ProgressoSchema.safeParse(JSON.parse(atual.replace(/^﻿/, ""))).success;
    } catch {
      ok = false;
    }
    if (!ok) throw new ErroProgressoBloqueado("progresso.json está ilegível; corrija o arquivo antes de continuar");
  }

  const tmp = `${destino}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(r.data, null, 2) + "\n", "utf-8");
  await fs.rename(tmp, destino);
}
