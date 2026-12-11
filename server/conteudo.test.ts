import { expect, test } from "vitest";
import { carregarAssunto, lerMaterial, listarAssuntos } from "./conteudo";
import { assuntoCompleto, escrever, montarRaiz } from "./teste-util";
import { progressoVazio } from "../shared/schemas";
import { idsRevisaveis } from "../shared/api";

test("carrega assunto completo sem erros", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toEqual([]);
  expect(a.assunto?.titulo).toBe("RD");
  expect(a.quizzes["rodada-1"].questoes).toHaveLength(2);
  expect(a.trilha?.modulos).toHaveLength(2);
  expect(a.flashcards).toHaveLength(1);
  expect(a.desafios).toHaveLength(1);
  expect(a.materiais).toEqual([{ id: "resumo", titulo: "Resumo", arquivo: "01-resumo.md" }]);
  expect(idsRevisaveis(a)).toEqual(new Set(["q:q1", "q:q2", "c:c1"]));
});

test("JSON inválido vira erro com o nome do arquivo e não derruba os outros arquivos", async () => {
  const raiz = await montarRaiz({ ...assuntoCompleto, "rd/flashcards.json": "{ quebrado" });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0].arquivo).toBe("flashcards.json");
  expect(a.flashcards).toBeUndefined();
  expect(a.trilha?.modulos).toHaveLength(2);
});

test("erro de esquema aponta o caminho do campo", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/desafios.json": { desafios: [{ id: "d1", titulo: "D", dificuldade: "media", enunciadoMd: "x" }] },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0]).toMatchObject({ arquivo: "desafios.json", caminho: "desafios[0].dificuldade" });
});

test("recupera depois de corrigir o arquivo", async () => {
  const raiz = await montarRaiz({ ...assuntoCompleto, "rd/flashcards.json": "{ quebrado" });
  expect((await carregarAssunto(raiz, "rd")).erros).toHaveLength(1);
  await escrever(raiz, "rd/flashcards.json", { cartoes: [{ id: "c1", frente: "f", verso: "v" }] });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toEqual([]);
  expect(a.flashcards).toHaveLength(1);
});

test("id duplicado entre quizzes", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/quizzes/rodada-2.json": {
      titulo: "R2",
      questoes: [{ id: "q2", tipo: "aberta", enunciadoMd: "?", respostaMd: "a", explicacaoMd: "e" }],
    },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0].arquivo).toBe("quizzes/rodada-2.json");
  expect(a.erros[0].mensagem).toContain("q2");
});

test("id duplicado entre cartões", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/flashcards.json": {
      cartoes: [
        { id: "c1", frente: "f", verso: "v" },
        { id: "c1", frente: "g", verso: "w" },
      ],
    },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0]).toMatchObject({ arquivo: "flashcards.json", caminho: "cartoes[1].id" });
  expect(a.erros[0].mensagem).toContain("c1");
});

test("material inexistente referenciado", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/assunto.json": {
      titulo: "RD",
      objetivo: "Passar",
      materiais: [
        { id: "resumo", titulo: "Resumo", arquivo: "01-resumo.md" },
        { id: "fantasma", titulo: "F", arquivo: "99-nao-existe.md" },
      ],
    },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0]).toMatchObject({ arquivo: "assunto.json", caminho: "materiais[1].arquivo" });
});

test("lição apontando para material inexistente", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/trilha.json": {
      modulos: [{ id: "m1", titulo: "M1", resultado: "r", licoes: [{ titulo: "L", fonte: "x", material: "nada" }] }],
    },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0]).toMatchObject({ arquivo: "trilha.json", caminho: "modulos[0].licoes[0].material" });
});

test("assunto.json ausente vira erro", async () => {
  const raiz = await montarRaiz({ "rd/flashcards.json": { cartoes: [] } });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.assunto).toBeNull();
  expect(a.erros[0].arquivo).toBe("assunto.json");
});

test("progresso ausente vira progressoVazio", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  const a = await carregarAssunto(raiz, "rd");
  expect(a.progresso).toEqual(progressoVazio());
  expect(a.progressoBloqueado).toBe(false);
});

test("lerMaterial devolve o markdown ou null", async () => {
  const raiz = await montarRaiz(assuntoCompleto);
  expect(await lerMaterial(raiz, "rd", "resumo")).toContain("## Parte 1");
  expect(await lerMaterial(raiz, "rd", "nada")).toBeNull();
  expect(await lerMaterial(raiz, "../fora", "resumo")).toBeNull();
});

test("id duplicado no glossario.json vira erro", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/glossario.json": {
      termos: [
        { id: "t1", termo: "Latência", definicaoMd: "Tempo." },
        { id: "t1", termo: "Throughput", definicaoMd: "Vazão." },
      ],
    },
  });
  const a = await carregarAssunto(raiz, "rd");
  expect(a.erros).toHaveLength(1);
  expect(a.erros[0]).toMatchObject({ arquivo: "glossario.json", caminho: "termos[1].id" });
});

test("listarAssuntos ignora _exemplo e calcula percentualTrilha", async () => {
  const raiz = await montarRaiz({
    ...assuntoCompleto,
    "rd/progresso.json": {
      ...progressoVazio(),
      modulos: { m1: { concluido: true }, sumiu: { concluido: true } },
      revisao: {
        "q:q2": { etapa: 0, proxima: "2000-01-01", historico: [] },
        "q:sumiu": { etapa: 0, proxima: "2000-01-01", historico: [] },
      },
    },
    "_exemplo/assunto.json": { titulo: "Ex", objetivo: "x" },
  });
  const lista = await listarAssuntos(raiz);
  expect(lista).toEqual([{ slug: "rd", titulo: "RD", objetivo: "Passar", percentualTrilha: 50, vencidosHoje: 1, erros: 0 }]);
});
