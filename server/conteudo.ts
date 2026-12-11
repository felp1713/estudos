import fs from "node:fs/promises";
import path from "node:path";
import type { ZodType } from "zod";
import {
  AssuntoSchema,
  DesafiosSchema,
  FlashcardsSchema,
  GlossarioSchema,
  ProgressoSchema,
  QuizSchema,
  TrilhaSchema,
  progressoVazio,
  type Quiz,
} from "../shared/schemas";
import { idsRevisaveis, percentualTrilha, type AssuntoCarregado, type ErroValidacao, type ResumoAssunto } from "../shared/api";
import { hojeLocal, itensVencidos } from "../shared/revisao";

const SLUG_VALIDO = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;

export function slugValido(slug: string): boolean {
  return SLUG_VALIDO.test(slug);
}

/** Formata ["questoes", 0, "opcoes"] como "questoes[0].opcoes". */
export function formatarCaminho(caminho: (string | number)[]): string {
  return caminho.reduce<string>((acc, p) => (typeof p === "number" ? `${acc}[${p}]` : acc ? `${acc}.${p}` : p), "");
}

async function existe(arquivo: string): Promise<boolean> {
  try {
    await fs.access(arquivo);
    return true;
  } catch {
    return false;
  }
}

type Leitura<T> = { estado: "ausente" } | { estado: "ok"; dados: T } | { estado: "erro" };

/** Lê e valida um JSON. Erros de leitura/parse/esquema vão para `erros`; nunca lança. */
async function lerJson<T>(dir: string, rel: string, schema: ZodType<T>, erros: ErroValidacao[]): Promise<Leitura<T>> {
  let bruto: string;
  try {
    bruto = await fs.readFile(path.join(dir, rel), "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { estado: "ausente" };
    erros.push({ arquivo: rel, caminho: "", mensagem: `não foi possível ler: ${(e as Error).message}` });
    return { estado: "erro" };
  }
  let json: unknown;
  try {
    json = JSON.parse(bruto.replace(/^﻿/, ""));
  } catch (e) {
    erros.push({ arquivo: rel, caminho: "", mensagem: `JSON inválido: ${(e as Error).message}` });
    return { estado: "erro" };
  }
  const r = schema.safeParse(json);
  if (!r.success) {
    for (const issue of r.error.issues) {
      erros.push({ arquivo: rel, caminho: formatarCaminho(issue.path), mensagem: issue.message });
    }
    return { estado: "erro" };
  }
  return { estado: "ok", dados: r.data };
}

/** Registra erro para cada id repetido; `vistos` guarda o arquivo onde o id apareceu primeiro. */
function checarIds(
  itens: { id: string }[],
  arquivo: string,
  campo: string,
  vistos: Map<string, string>,
  erros: ErroValidacao[],
) {
  itens.forEach((item, i) => {
    const anterior = vistos.get(item.id);
    if (anterior !== undefined) {
      const onde = anterior === arquivo ? "neste arquivo" : `em ${anterior}`;
      erros.push({ arquivo, caminho: `${campo}[${i}].id`, mensagem: `id "${item.id}" duplicado (já usado ${onde})` });
    } else {
      vistos.set(item.id, arquivo);
    }
  });
}

export async function carregarAssunto(raiz: string, slug: string): Promise<AssuntoCarregado> {
  const dir = path.join(raiz, slug);
  const erros: ErroValidacao[] = [];
  const resultado: AssuntoCarregado = {
    slug,
    assunto: null,
    materiais: [],
    quizzes: {},
    progresso: progressoVazio(),
    progressoBloqueado: false,
    erros,
  };

  const assunto = await lerJson(dir, "assunto.json", AssuntoSchema, erros);
  if (assunto.estado === "ok") resultado.assunto = assunto.dados;
  if (assunto.estado === "ausente") {
    erros.push({ arquivo: "assunto.json", caminho: "", mensagem: "arquivo obrigatório ausente" });
  }

  // Materiais: todos entram na lista; os que não existem no disco viram erro.
  const materiais = resultado.assunto?.materiais ?? [];
  checarIds(materiais, "assunto.json", "materiais", new Map(), erros);
  for (const [i, m] of materiais.entries()) {
    if (!(await existe(path.join(dir, "materiais", m.arquivo)))) {
      erros.push({
        arquivo: "assunto.json",
        caminho: `materiais[${i}].arquivo`,
        mensagem: `arquivo "materiais/${m.arquivo}" não existe`,
      });
    }
  }
  resultado.materiais = materiais;
  const idsMateriais = new Set(materiais.map((m) => m.id));

  const trilha = await lerJson(dir, "trilha.json", TrilhaSchema, erros);
  if (trilha.estado === "ok") {
    resultado.trilha = trilha.dados;
    checarIds(trilha.dados.modulos, "trilha.json", "modulos", new Map(), erros);
    trilha.dados.modulos.forEach((mod, i) =>
      mod.licoes?.forEach((l, j) => {
        if (l.material !== undefined && !idsMateriais.has(l.material)) {
          erros.push({
            arquivo: "trilha.json",
            caminho: `modulos[${i}].licoes[${j}].material`,
            mensagem: `material "${l.material}" não existe em assunto.json › materiais`,
          });
        }
      }),
    );
  }

  // Quizzes: um arquivo por rodada, ids de questão únicos entre todos.
  let arquivosQuiz: string[] = [];
  try {
    arquivosQuiz = (await fs.readdir(path.join(dir, "quizzes"))).filter((f) => f.endsWith(".json")).sort();
  } catch {
    /* sem pasta de quizzes */
  }
  const idsQuestoes = new Map<string, string>();
  for (const f of arquivosQuiz) {
    const rel = `quizzes/${f}`;
    const quiz = await lerJson<Quiz>(dir, rel, QuizSchema, erros);
    if (quiz.estado !== "ok") continue;
    checarIds(quiz.dados.questoes, rel, "questoes", idsQuestoes, erros);
    resultado.quizzes[f.slice(0, -".json".length)] = quiz.dados;
  }

  const flash = await lerJson(dir, "flashcards.json", FlashcardsSchema, erros);
  if (flash.estado === "ok") {
    checarIds(flash.dados.cartoes, "flashcards.json", "cartoes", new Map(), erros);
    resultado.flashcards = flash.dados.cartoes;
  }

  const desafios = await lerJson(dir, "desafios.json", DesafiosSchema, erros);
  if (desafios.estado === "ok") {
    checarIds(desafios.dados.desafios, "desafios.json", "desafios", new Map(), erros);
    resultado.desafios = desafios.dados.desafios;
  }

  const glossario = await lerJson(dir, "glossario.json", GlossarioSchema, erros);
  if (glossario.estado === "ok") {
    checarIds(glossario.dados.termos, "glossario.json", "termos", new Map(), erros);
    resultado.glossario = glossario.dados.termos;
  }

  const progresso = await lerJson(dir, "progresso.json", ProgressoSchema, erros);
  if (progresso.estado === "ok") resultado.progresso = progresso.dados;
  if (progresso.estado === "erro") {
    resultado.progressoBloqueado = true;
    erros.push({
      arquivo: "progresso.json",
      caminho: "",
      mensagem: "progresso ilegível: o app não vai gravar nada até o arquivo ser corrigido (o histórico está preservado no arquivo e no git)",
    });
  }

  return resultado;
}

/** Slugs de pastas de assunto (com assunto.json ou não). `incluirOcultos` inclui os que começam com "_". */
export async function listarSlugs(raiz: string, incluirOcultos = false): Promise<string[]> {
  let entradas: import("node:fs").Dirent[] = [];
  try {
    entradas = await fs.readdir(raiz, { withFileTypes: true });
  } catch {
    return [];
  }
  return entradas
    .filter((e) => e.isDirectory() && !e.name.startsWith(".") && slugValido(e.name))
    .filter((e) => incluirOcultos || !e.name.startsWith("_"))
    .map((e) => e.name)
    .sort();
}

export async function listarAssuntos(raiz: string): Promise<ResumoAssunto[]> {
  const hoje = hojeLocal();
  const slugs = await listarSlugs(raiz);
  return Promise.all(
    slugs.map(async (slug) => {
      const a = await carregarAssunto(raiz, slug);
      return {
        slug,
        titulo: a.assunto?.titulo ?? slug,
        objetivo: a.assunto?.objetivo ?? "",
        percentualTrilha: percentualTrilha(a),
        vencidosHoje: itensVencidos(a.progresso.revisao, idsRevisaveis(a), hoje).length,
        erros: a.erros.length,
      };
    }),
  );
}

export async function lerMaterial(raiz: string, slug: string, id: string): Promise<string | null> {
  if (!slugValido(slug)) return null;
  const erros: ErroValidacao[] = [];
  const assunto = await lerJson(path.join(raiz, slug), "assunto.json", AssuntoSchema, erros);
  if (assunto.estado !== "ok") return null;
  const m = assunto.dados.materiais?.find((x) => x.id === id);
  if (!m) return null;
  const dirMateriais = path.resolve(raiz, slug, "materiais");
  const arquivo = path.resolve(dirMateriais, m.arquivo);
  if (!arquivo.startsWith(dirMateriais + path.sep)) return null;
  try {
    return await fs.readFile(arquivo, "utf-8");
  } catch {
    return null;
  }
}
