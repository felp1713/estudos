import { expect, test } from "vitest";
import { criarSincronizador } from "./sincronizador";
import { progressoVazio, type Progresso } from "../../shared/schemas";
import type { AssuntoCarregado } from "../../shared/api";

function adiado<T>() {
  let resolver!: (v: T) => void;
  let rejeitar!: (e: unknown) => void;
  const promessa = new Promise<T>((res, rej) => {
    resolver = res;
    rejeitar = rej;
  });
  return { promessa, resolver, rejeitar };
}

const assunto = (progresso: Progresso, bloqueado = false): AssuntoCarregado => ({
  slug: "rd",
  assunto: { titulo: "RD", objetivo: "x" },
  materiais: [],
  quizzes: {},
  progresso,
  progressoBloqueado: bloqueado,
  erros: [],
});

const comModulo = (id: string): Progresso => ({ ...progressoVazio(), modulos: { [id]: { concluido: true } } });
const tique = () => new Promise((r) => setTimeout(r, 0));

test("recarga lenta não sobrescreve um progresso salvo enquanto ela acontecia", async () => {
  const gets: ReturnType<typeof adiado<AssuntoCarregado>>[] = [];
  const s = criarSincronizador({
    buscar: () => {
      const d = adiado<AssuntoCarregado>();
      gets.push(d);
      return d.promessa;
    },
    gravar: async () => {},
    aoMudar: () => {},
    aoErro: () => {},
  });
  const primeira = s.recarregar();
  gets[0].resolver(assunto(progressoVazio()));
  await primeira;

  // O Claude edita um arquivo: começa uma recarga lenta…
  const recarga = s.recarregar();
  // …e durante ela o Felipe conclui um módulo (a gravação termina antes da recarga).
  await s.salvar(comModulo("m1"));
  // A recarga volta com o progresso lido do disco ANTES da gravação.
  gets[1].resolver(assunto(progressoVazio()));
  await recarga;

  expect(s.atual()?.progresso).toEqual(comModulo("m1"));
});

test("gravações vão para o servidor uma de cada vez, na ordem", async () => {
  const ordem: string[] = [];
  const pendentes: ReturnType<typeof adiado<void>>[] = [];
  const s = criarSincronizador({
    buscar: async () => assunto(progressoVazio()),
    gravar: (p) => {
      ordem.push(`inicio:${Object.keys(p.modulos)[0]}`);
      const d = adiado<void>();
      pendentes.push(d);
      return d.promessa.then(() => {
        ordem.push(`fim:${Object.keys(p.modulos)[0]}`);
      });
    },
    aoMudar: () => {},
    aoErro: () => {},
  });
  await s.recarregar();
  const g1 = s.salvar(comModulo("m1"));
  const g2 = s.salvar(comModulo("m2"));
  await tique();
  expect(ordem).toEqual(["inicio:m1"]); // a segunda espera a primeira terminar
  pendentes[0].resolver();
  await tique();
  await tique();
  expect(ordem).toEqual(["inicio:m1", "fim:m1", "inicio:m2"]);
  pendentes[1].resolver();
  await Promise.all([g1, g2]);
  expect(ordem).toEqual(["inicio:m1", "fim:m1", "inicio:m2", "fim:m2"]);
});

test("resposta que chega depois de descartar o sincronizador é ignorada", async () => {
  const d = adiado<AssuntoCarregado>();
  const mudancas: unknown[] = [];
  const s = criarSincronizador({
    buscar: () => d.promessa,
    gravar: async () => {},
    aoMudar: (a) => mudancas.push(a),
    aoErro: () => {},
  });
  const r = s.recarregar();
  s.descartar();
  d.resolver(assunto(progressoVazio()));
  await r;
  expect(mudancas).toEqual([]);
  expect(s.atual()).toBeNull();
});

test("progresso bloqueado não grava e avisa", async () => {
  const gravados: Progresso[] = [];
  const erros: string[] = [];
  const s = criarSincronizador({
    buscar: async () => assunto(progressoVazio(), true),
    gravar: async (p) => {
      gravados.push(p);
    },
    aoMudar: () => {},
    aoErro: (m) => erros.push(m),
  });
  await s.recarregar();
  await s.salvar(comModulo("m1"));
  expect(gravados).toEqual([]);
  expect(erros).toHaveLength(1);
  expect(s.atual()?.progresso).toEqual(progressoVazio());
});

test("falha na gravação avisa e recarrega do disco", async () => {
  let buscas = 0;
  const erros: string[] = [];
  const s = criarSincronizador({
    buscar: async () => {
      buscas++;
      return assunto(progressoVazio());
    },
    gravar: async () => {
      throw new Error("erro 500");
    },
    aoMudar: () => {},
    aoErro: (m) => erros.push(m),
  });
  await s.recarregar();
  await s.salvar(comModulo("m1"));
  await tique();
  expect(erros[0]).toContain("erro 500");
  expect(buscas).toBe(2);
  expect(s.atual()?.progresso).toEqual(progressoVazio());
});
