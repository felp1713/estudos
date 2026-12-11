import { describe, expect, test } from "vitest";
import { compilarGlossario, remarkGlossario, segmentarTexto } from "./glossario";
import type { TermoGlossario } from "../../shared/schemas";

const TERMOS: TermoGlossario[] = [
  { id: "latencia", termo: "Latência", definicaoMd: "Tempo de 1 operação." },
  { id: "idempotencia", termo: "Idempotência", apelidos: ["idempotente", "idempotentes"], definicaoMd: "Rodar N vezes = 1 vez." },
  { id: "ff", termo: "Feature Flag", apelidos: ["Feature Flags"], definicaoMd: "Chave de funcionalidade." },
  { id: "cache-aside", termo: "Cache-Aside", definicaoMd: "Padrão de cache." },
  { id: "ast", termo: "AST", definicaoMd: "Árvore de sintaxe abstrata." },
  { id: "p95", termo: "p95", apelidos: ["p99"], definicaoMd: "Percentil." },
];

describe("glossario", () => {
  test("casa termos com acentos em português e preserva maiúsculas/minúsculas originais", () => {
    const c = compilarGlossario(TERMOS);
    const segs = segmentarTexto("A latência cai e o job fica Idempotente.", c);
    expect(segs).toEqual([
      { tipo: "texto", valor: "A " },
      { tipo: "termo", valor: "latência", id: "latencia" },
      { tipo: "texto", valor: " cai e o job fica " },
      { tipo: "termo", valor: "Idempotente", id: "idempotencia" },
      { tipo: "texto", valor: "." },
    ]);
  });

  test("prefere o termo mais longo (Feature Flags antes de Feature Flag) e suporta hífen e barra", () => {
    const c = compilarGlossario(TERMOS);
    const segs = segmentarTexto("Usamos Feature Flags, Cache-Aside e p95/p99.", c);
    expect(segs.filter((s) => s.tipo === "termo")).toEqual([
      { tipo: "termo", valor: "Feature Flags", id: "ff" },
      { tipo: "termo", valor: "Cache-Aside", id: "cache-aside" },
      { tipo: "termo", valor: "p95", id: "p95" },
      { tipo: "termo", valor: "p99", id: "p95" },
    ]);
  });

  test("não casa pedaços dentro de outras palavras (ex.: AST dentro de cadastro ou fast-food)", () => {
    const c = compilarGlossario(TERMOS);
    const segs = segmentarTexto("O cadastro fast-food gera uma AST limpa.", c);
    expect(segs.filter((s) => s.tipo === "termo")).toEqual([{ tipo: "termo", valor: "AST", id: "ast" }]);
  });

  test("remarkGlossario ignora títulos, links e blocos de código", () => {
    const c = compilarGlossario(TERMOS);
    const arvore = {
      type: "root",
      children: [
        { type: "heading", children: [{ type: "text", value: "Latência" }] },
        { type: "code", value: "latência = 10" },
        {
          type: "paragraph",
          children: [
            { type: "text", value: "Medimos a latência e " },
            { type: "inlineCode", value: "AST" },
            { type: "text", value: " com " },
            { type: "link", children: [{ type: "text", value: "Feature Flags" }] },
          ],
        },
      ],
    };
    remarkGlossario(c)()(arvore);
    expect(arvore.children[0].children?.[0].type).toBe("text");
    const p = arvore.children[2].children!;
    expect(p.map((n) => n.type)).toEqual(["text", "termoGlossario", "text", "inlineCode", "text", "link"]);
  });
});
