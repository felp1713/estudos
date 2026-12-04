import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Cria uma raiz temporária com arquivos { "slug/arquivo": conteudo } (objetos viram JSON). */
export async function montarRaiz(arquivos: Record<string, unknown>): Promise<string> {
  const raiz = await fs.mkdtemp(path.join(os.tmpdir(), "estudos-"));
  for (const [rel, conteudo] of Object.entries(arquivos)) await escrever(raiz, rel, conteudo);
  return raiz;
}

export async function escrever(raiz: string, rel: string, conteudo: unknown) {
  const destino = path.join(raiz, rel);
  await fs.mkdir(path.dirname(destino), { recursive: true });
  await fs.writeFile(destino, typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo, null, 2));
}

export const assuntoCompleto = {
  "rd/assunto.json": {
    titulo: "RD",
    objetivo: "Passar",
    materiais: [{ id: "resumo", titulo: "Resumo", arquivo: "01-resumo.md" }],
  },
  "rd/materiais/01-resumo.md": "# Resumo\n\n## Parte 1\ntexto",
  "rd/trilha.json": {
    modulos: [
      { id: "m1", titulo: "M1", resultado: "r1", licoes: [{ titulo: "L", fonte: "local", material: "resumo" }] },
      { id: "m2", titulo: "M2", resultado: "r2" },
    ],
  },
  "rd/quizzes/rodada-1.json": {
    titulo: "Rodada 1",
    questoes: [
      { id: "q1", tipo: "multipla", enunciadoMd: "?", opcoes: ["a", "b"], correta: 0, respostaMd: "a", explicacaoMd: "e" },
      { id: "q2", tipo: "aberta", enunciadoMd: "?", respostaMd: "a", explicacaoMd: "e" },
    ],
  },
  "rd/flashcards.json": { cartoes: [{ id: "c1", frente: "f", verso: "v" }] },
  "rd/desafios.json": { desafios: [{ id: "d1", titulo: "D", dificuldade: "facil", enunciadoMd: "x" }] },
};
