import { useCallback, useMemo, useState } from "react";
import { idsRevisaveis, type AssuntoCarregado } from "../../shared/api";
import { agenda, hojeLocal, INTERVALOS, itensVencidos } from "../../shared/revisao";
import type { Cartao, Questao } from "../../shared/schemas";
import CartaoVirando from "../components/CartaoVirando";
import Markdown from "../components/Markdown";
import { registrarResposta } from "../lib/progresso";
import { diaDoMes, diaSemana, plural, quandoRelativo } from "../lib/datas";
import { corrigirMultipla } from "./quiz-logica";
import { Gabarito, OpcoesMultipla } from "./Quiz";
import { BotoesAutoavaliacao, embaralhar } from "./Cartoes";
import type { PropsAba } from "./Assunto";

type Item = { chave: string; questao: Questao; quiz: string } | { chave: string; cartao: Cartao };

function resolver(a: AssuntoCarregado, chave: string): Item | null {
  const id = chave.slice(2);
  if (chave.startsWith("q:")) {
    for (const quiz of Object.values(a.quizzes)) {
      const questao = quiz.questoes.find((q) => q.id === id);
      if (questao) return { chave, questao, quiz: quiz.titulo };
    }
  }
  if (chave.startsWith("c:")) {
    const cartao = a.flashcards?.find((c) => c.id === id);
    if (cartao) return { chave, cartao };
  }
  return null;
}

function ItemQuestao({ q, origem, onResponder }: { q: Questao; origem: string; onResponder: (acertou: boolean) => void }) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [revelada, setRevelada] = useState(false);
  const escolher = useCallback((i: number) => setEscolhida((e) => (e === null ? i : e)), []);
  return (
    <div className="space-y-5">
      <p className="text-sm text-tinta-3">Questão de “{origem}”</p>
      <Markdown texto={q.enunciadoMd} />
      {q.tipo === "multipla" ? (
        <>
          <OpcoesMultipla q={q} escolhida={escolhida} onEscolher={escolher} />
          {escolhida !== null && (
            <>
              <Gabarito q={q} mostrarResposta={false} />
              <div className="flex justify-end">
                <button type="button" className="botao botao-primario" autoFocus onClick={() => onResponder(corrigirMultipla(q, escolhida))}>
                  Próximo item
                </button>
              </div>
            </>
          )}
        </>
      ) : !revelada ? (
        <div className="space-y-2">
          <p className="text-sm text-tinta-2">Responda de cabeça (ou no papel) e depois confira.</p>
          <button type="button" className="botao botao-primario" onClick={() => setRevelada(true)}>
            Ver resposta
          </button>
        </div>
      ) : (
        <>
          <Gabarito q={q} />
          <BotoesAutoavaliacao ativo onResponder={onResponder} />
        </>
      )}
    </div>
  );
}

function ItemCartao({ c, onResponder }: { c: Cartao; onResponder: (acertou: boolean) => void }) {
  const [virado, setVirado] = useState(false);
  const virar = useCallback(() => setVirado((v) => !v), []);
  const responder = useCallback((acertou: boolean) => virado && onResponder(acertou), [virado, onResponder]);
  return (
    <div className="space-y-5">
      <p className="text-sm text-tinta-3">Cartão</p>
      <CartaoVirando frente={c.frente} verso={c.verso} virado={virado} onVirar={virar} />
      <BotoesAutoavaliacao ativo={virado} onResponder={responder} />
    </div>
  );
}

function Agenda({ a }: { a: AssuntoCarregado }) {
  const hoje = hojeLocal();
  const dias = agenda(a.progresso.revisao, idsRevisaveis(a), hoje, 30);
  const maximo = Math.max(1, ...dias.map((d) => d.quantidade));
  const total = dias.reduce((s, d) => s + d.quantidade, 0);
  return (
    <section className="mt-10 sm:mt-14" aria-labelledby="titulo-agenda">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="titulo-agenda" className="font-serif text-xl font-semibold">
          Próximos 30 dias
        </h3>
        <p className="text-sm text-tinta-2">
          {total === 0 ? "Nada agendado ainda." : `${plural(total, "item agendado", "itens agendados")}.`} Intervalos de{" "}
          {INTERVALOS.join(", ")} dias.
        </p>
      </div>
      {/* 30 dias em 3 linhas de 10 no celular, 2 de 15 no tablet e uma só no desktop: nada de rolar de lado. */}
      <div className="mt-4 pb-2">
        <ol className="grid grid-cols-10 gap-x-1 gap-y-3 sm:grid-cols-15 lg:grid-cols-30">
          {dias.map((d, i) => {
            const ehHoje = i === 0;
            const domingo = diaSemana(d.data) === "dom";
            const altura = d.quantidade === 0 ? 0 : 15 + (d.quantidade / maximo) * 85; // % da coluna
            return (
              <li
                key={d.data}
                className={`flex flex-col items-center gap-1 rounded-md pt-1.5 pb-1 ${ehHoje ? "bg-superficie ring-1 ring-linha-forte" : ""}`}
                title={`${d.data}: ${plural(d.quantidade, "item", "itens")}`}
              >
                <span className={`text-xs tabular-nums ${d.quantidade ? "font-semibold" : "text-tinta-3"} ${ehHoje && d.quantidade ? "text-aviso" : ""}`}>
                  {d.quantidade || "·"}
                </span>
                <div className="flex h-10 w-full items-end justify-center sm:h-16">
                  <div
                    className={`w-3/5 rounded-sm ${ehHoje ? "bg-aviso" : "bg-tinta-2"}`}
                    style={{ height: `${altura}%`, opacity: ehHoje ? 1 : 0.75 }}
                  />
                </div>
                <span className={`text-[0.7rem] ${domingo ? "text-tinta-2" : "text-tinta-3"}`}>{ehHoje ? "hoje" : diaSemana(d.data)}</span>
                <span className={`text-xs tabular-nums ${ehHoje ? "font-semibold" : "text-tinta-2"}`}>{diaDoMes(d.data)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default function Revisao({ a, ctx }: PropsAba) {
  const hoje = hojeLocal();
  const validos = useMemo(() => idsRevisaveis(a), [a]);
  // A sessão é uma foto dos vencidos no momento em que a tela abriu, misturados.
  const [sessao, setSessao] = useState<string[]>(() => embaralhar(itensVencidos(a.progresso.revisao, validos, hoje)));
  const [indice, setIndice] = useState(0);
  const [placar, setPlacar] = useState({ acertos: 0, erros: 0 });

  const itens = sessao.map((k) => resolver(a, k)).filter((x): x is Item => x !== null);
  const atual = itens[indice];

  const responder = useCallback(
    (acertou: boolean) => {
      if (!atual) return;
      void ctx.mudar((p) => registrarResposta(p, atual.chave, "revisao", acertou, hojeLocal()));
      setPlacar((s) => (acertou ? { ...s, acertos: s.acertos + 1 } : { ...s, erros: s.erros + 1 }));
      setIndice((i) => i + 1);
    },
    [atual, ctx],
  );

  const restantes = itensVencidos(a.progresso.revisao, validos, hoje);
  const proxima = Object.entries(a.progresso.revisao)
    .filter(([k, e]) => validos.has(k) && e.proxima > hoje)
    .map(([, e]) => e.proxima)
    .sort()[0];

  return (
    <div className="mx-auto max-w-3xl">
      {atual ? (
        <>
          <div className="mb-6 flex items-center gap-4">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-linha" aria-hidden>
              <div className="h-full rounded-full bg-tinta transition-[width]" style={{ width: `${(indice / itens.length) * 100}%` }} />
            </div>
            <span className="text-sm tabular-nums text-tinta-2">
              {indice + 1} de {itens.length}
            </span>
          </div>
          {"questao" in atual ? (
            <ItemQuestao key={atual.chave} q={atual.questao} origem={atual.quiz} onResponder={responder} />
          ) : (
            <ItemCartao key={atual.chave} c={atual.cartao} onResponder={responder} />
          )}
        </>
      ) : (
        <div className="rounded-xl border border-linha bg-superficie px-5 py-7 text-center sm:px-7 sm:py-8">
          <h3 className="font-serif text-2xl font-semibold">Nada para revisar hoje 🎉</h3>
          {placar.acertos + placar.erros > 0 && (
            <p className="mt-2 text-tinta-2">
              Sessão concluída: <span className="font-medium text-ok">{plural(placar.acertos, "acerto", "acertos")}</span>,{" "}
              <span className="font-medium text-erro">{plural(placar.erros, "erro", "erros")}</span>. Acertos avançam uma etapa; erros
              voltam amanhã.
            </p>
          )}
          {proxima && <p className="mt-2 text-tinta-2">Próxima revisão {quandoRelativo(hoje, proxima)}.</p>}
          {!proxima && placar.acertos + placar.erros === 0 && (
            <p className="mt-2 text-tinta-2">Questões erradas no quiz e cartões estudados aparecem aqui no dia certo.</p>
          )}
          {restantes.length > 0 && (
            <button
              type="button"
              className="botao botao-primario mt-6"
              onClick={() => {
                setSessao(embaralhar(restantes));
                setIndice(0);
                setPlacar({ acertos: 0, erros: 0 });
              }}
            >
              Revisar {plural(restantes.length, "item vencido", "itens vencidos")}
            </button>
          )}
        </div>
      )}
      <Agenda a={a} />
    </div>
  );
}
