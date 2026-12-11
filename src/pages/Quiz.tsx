import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Check, X } from "lucide-react";
import type { Questao, Quiz as TQuiz } from "../../shared/schemas";
import { hojeLocal } from "../../shared/revisao";
import Markdown from "../components/Markdown";
import { agoraLocal, registrarResposta, registrarTentativaQuiz } from "../lib/progresso";
import { dataHora, plural } from "../lib/datas";
import { corrigirMultipla, resumoTentativa, type Respostas } from "./quiz-logica";
import type { PropsAba } from "./Assunto";

type Jogo = { quizId: string; indice: number; respostas: Respostas; terminado: boolean };

/** Bloco de resposta esperada + explicação, usado no quiz e na revisão. */
export function Gabarito({ q, mostrarResposta = true }: { q: Questao; mostrarResposta?: boolean }) {
  return (
    <div className="space-y-4 rounded-lg border border-linha bg-afundado/60 px-4 py-4 sm:px-5">
      {mostrarResposta && (
        <div>
          <p className="mb-1.5 text-sm font-semibold">Resposta esperada</p>
          <Markdown texto={q.respostaMd} compacto />
        </div>
      )}
      <div>
        <p className="mb-1.5 text-sm font-semibold">Explicação</p>
        <Markdown texto={q.explicacaoMd} compacto />
      </div>
    </div>
  );
}

/** Opções clicáveis de uma múltipla escolha, com correção imediata. */
export function OpcoesMultipla({
  q,
  escolhida,
  onEscolher,
}: {
  q: Questao;
  escolhida: number | null;
  onEscolher: (i: number) => void;
}) {
  const respondida = escolhida !== null;
  useEffect(() => {
    if (respondida) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= (q.opcoes?.length ?? 0)) onEscolher(n - 1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [respondida, q, onEscolher]);

  return (
    <ul className="space-y-2">
      {q.opcoes?.map((op, i) => {
        const certa = i === q.correta;
        const estilo = !respondida
          ? "border-linha-forte bg-superficie hover:border-tinta-2"
          : certa
            ? "border-ok bg-ok-fundo"
            : i === escolhida
              ? "border-erro bg-erro-fundo"
              : "border-linha bg-superficie opacity-60";
        return (
          <li key={i}>
            <button
              type="button"
              disabled={respondida}
              onClick={() => onEscolher(i)}
              className={`flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors disabled:cursor-default ${estilo}`}
            >
              <span className="mt-0.5 w-5 shrink-0 text-sm tabular-nums text-tinta-3">
                {respondida && certa ? (
                  <Check size={18} className="text-ok" aria-label="correta" />
                ) : respondida && i === escolhida ? (
                  <X size={18} className="text-erro" aria-label="sua resposta" />
                ) : (
                  i + 1
                )}
              </span>
              <Markdown texto={op} compacto semGlossario className="min-w-0 flex-1 [&>*]:mt-0" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function ListaRodadas({ a, onComecar }: PropsAba & { onComecar: (id: string) => void }) {
  const ids = Object.keys(a.quizzes);
  const [historicoAberto, setHistoricoAberto] = useState<string | null>(null);
  return (
    <ul className="max-w-3xl divide-y divide-linha border-y border-linha">
      {ids.map((id) => {
        const quiz = a.quizzes[id];
        const tentativas = a.progresso.quizzes[id]?.tentativas ?? [];
        const ultima = tentativas.at(-1);
        const r = ultima ? resumoTentativa(ultima.respostas) : null;
        const modulo = quiz.modulo ? a.trilha?.modulos.find((m) => m.id === quiz.modulo) : undefined;
        return (
          <li key={id} className="py-5">
            <div className="flex flex-wrap items-center gap-4">
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl font-semibold">{quiz.titulo}</h3>
                <p className="mt-1 text-sm text-tinta-2">
                  {plural(quiz.questoes.length, "questão", "questões")}
                  {modulo && <> sobre “{modulo.titulo}”</>}
                </p>
                {r && ultima && (
                  <p className="mt-1 text-sm">
                    Última tentativa:{" "}
                    <span className={`font-semibold ${r.acertos === r.total ? "text-ok" : "text-tinta"}`}>
                      {r.acertos} de {r.total}
                    </span>{" "}
                    <span className="text-tinta-2">em {dataHora(ultima.em)}</span>
                  </p>
                )}
              </div>
              <button type="button" className={ultima ? "botao" : "botao botao-primario"} onClick={() => onComecar(id)}>
                {ultima ? "Refazer" : "Começar"}
              </button>
            </div>
            {tentativas.length > 0 && (
              <div className="mt-3">
                <button
                  type="button"
                  className="alvo-toque text-sm text-tinta-2 underline decoration-linha-forte underline-offset-4 hover:text-tinta"
                  aria-expanded={historicoAberto === id}
                  onClick={() => setHistoricoAberto(historicoAberto === id ? null : id)}
                >
                  {historicoAberto === id ? "Esconder histórico" : `Ver histórico (${plural(tentativas.length, "tentativa", "tentativas")})`}
                </button>
                {historicoAberto === id && (
                  <ol className="mt-2 space-y-1 text-sm">
                    {[...tentativas].reverse().map((t, i) => {
                      const rr = resumoTentativa(t.respostas);
                      return (
                        <li key={i} className="flex flex-wrap gap-x-4 tabular-nums">
                          <span className="w-32 text-tinta-2">{dataHora(t.em)}</span>
                          <span>
                            {rr.acertos} de {rr.total}
                          </span>
                          {rr.erradas.length > 0 && <span className="text-erro">{plural(rr.erradas.length, "erro", "erros")}</span>}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Resumo({ a, quiz, respostas, onRefazer, onVoltar }: PropsAba & { quiz: TQuiz; respostas: Respostas; onRefazer: () => void; onVoltar: () => void }) {
  const r = resumoTentativa(respostas);
  const porId = new Map(quiz.questoes.map((q) => [q.id, q]));
  return (
    <div className="max-w-3xl">
      <p className="text-sm text-tinta-2">{quiz.titulo}</p>
      <h3 className="mt-1 font-serif text-[1.75rem] font-semibold sm:text-3xl">
        {r.acertos} de {r.total} certas
      </h3>
      {r.erradas.length === 0 ? (
        <p className="mt-3 text-ok">Nenhum erro nesta rodada.</p>
      ) : (
        <>
          <p className="mt-3 text-tinta-2">
            {r.erradas.length === 1 ? "A questão errada já está agendada" : "As questões erradas já estão agendadas"} para
            revisão amanhã.
          </p>
          <ul className="mt-5 space-y-3">
            {r.erradas.map((id) => {
              const q = porId.get(id);
              if (!q) return null;
              const modulo = q.revisar ? a.trilha?.modulos.find((m) => m.id === q.revisar) : undefined;
              return (
                <li key={id} className="rounded-lg border border-erro/30 bg-superficie px-4 py-3">
                  <div className="line-clamp-3 text-[0.95rem]">
                    <Markdown texto={q.enunciadoMd} compacto />
                  </div>
                  {modulo && (
                    <p className="mt-2 text-sm">
                      Revisar:{" "}
                      <Link to={`/a/${a.slug}/trilha#modulo-${modulo.id}`} className="font-medium underline underline-offset-4">
                        {modulo.titulo}
                      </Link>
                    </p>
                  )}
                  {!modulo && q.revisar && <p className="mt-2 text-sm text-tinta-2">Revisar: {q.revisar}</p>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="botao botao-primario" onClick={onRefazer}>
          Refazer rodada
        </button>
        <button type="button" className="botao" onClick={onVoltar}>
          Voltar às rodadas
        </button>
      </div>
    </div>
  );
}

function Pergunta({
  q,
  numero,
  total,
  onResponder,
  onProxima,
  ultima,
}: {
  q: Questao;
  numero: number;
  total: number;
  onResponder: (resposta: string, acertou: boolean) => void;
  onProxima: () => void;
  ultima: boolean;
}) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [revelada, setRevelada] = useState(false);
  const [avaliada, setAvaliada] = useState<boolean | null>(null);

  const escolher = (i: number) => {
    if (escolhida !== null) return;
    setEscolhida(i);
    onResponder(q.opcoes?.[i] ?? String(i), corrigirMultipla(q, i));
  };
  const avaliar = (acertou: boolean) => {
    setAvaliada(acertou);
    onResponder(texto, acertou);
  };
  const respondida = q.tipo === "multipla" ? escolhida !== null : avaliada !== null;

  useEffect(() => {
    if (!respondida) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        onProxima();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [respondida, onProxima]);

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-4">
        <div
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-linha"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={numero}
          aria-label="Progresso da rodada"
        >
          <div className="h-full rounded-full bg-tinta transition-[width]" style={{ width: `${((numero - 1) / total) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-tinta-2">
          {numero} de {total}
        </span>
      </div>

      <div className="mt-6">
        <Markdown texto={q.enunciadoMd} />
      </div>

      <div className="mt-6 space-y-5">
        {q.tipo === "multipla" ? (
          <>
            <OpcoesMultipla q={q} escolhida={escolhida} onEscolher={escolher} />
            {escolhida !== null && <Gabarito q={q} mostrarResposta={false} />}
          </>
        ) : (
          <>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Sua resposta</span>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                disabled={revelada}
                rows={5}
                placeholder="Escreva com suas palavras antes de ver a resposta."
                className="w-full rounded-lg border border-linha-forte bg-superficie px-4 py-3 font-mono text-base leading-relaxed outline-none focus:border-tinta disabled:opacity-80 sm:text-sm"
              />
            </label>
            {!revelada ? (
              <button type="button" className="botao botao-primario" onClick={() => setRevelada(true)}>
                Ver resposta
              </button>
            ) : (
              <>
                <Gabarito q={q} />
                {avaliada === null ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="w-full text-sm text-tinta-2 sm:w-auto">Como foi?</span>
                    <button type="button" className="botao botao-erro flex-1 justify-center sm:flex-none" onClick={() => avaliar(false)}>
                      <X size={16} aria-hidden /> Errei
                    </button>
                    <button type="button" className="botao botao-ok flex-1 justify-center sm:flex-none" onClick={() => avaliar(true)}>
                      <Check size={16} aria-hidden /> Acertei
                    </button>
                  </div>
                ) : (
                  <p className={`text-sm font-medium ${avaliada ? "text-ok" : "text-erro"}`}>
                    {avaliada ? "Marcada como certa." : "Marcada como errada: volta na revisão amanhã."}
                  </p>
                )}
              </>
            )}
          </>
        )}

        {respondida && (
          <div className="flex justify-end border-t border-linha pt-5">
            <button type="button" className="botao botao-primario w-full justify-center sm:w-auto" onClick={onProxima} autoFocus>
              {ultima ? "Ver resultado" : "Próxima questão"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Quiz(props: PropsAba) {
  const { a, ctx } = props;
  const [jogo, setJogo] = useState<Jogo | null>(null);

  const comecar = (quizId: string) => setJogo({ quizId, indice: 0, respostas: {}, terminado: false });
  const quiz = jogo ? a.quizzes[jogo.quizId] : undefined;

  if (!jogo || !quiz) return <ListaRodadas {...props} onComecar={comecar} />;

  if (jogo.terminado) {
    return (
      <Resumo
        {...props}
        quiz={quiz}
        respostas={jogo.respostas}
        onRefazer={() => comecar(jogo.quizId)}
        onVoltar={() => setJogo(null)}
      />
    );
  }

  const q = quiz.questoes[jogo.indice];
  if (!q) return <ListaRodadas {...props} onComecar={comecar} />;
  const ultima = jogo.indice === quiz.questoes.length - 1;

  const responder = (resposta: string, acertou: boolean) => {
    setJogo((j) => (j ? { ...j, respostas: { ...j.respostas, [q.id]: { resposta, acertou } } } : j));
    void ctx.mudar((p) => registrarResposta(p, `q:${q.id}`, "quiz", acertou, hojeLocal()));
  };

  const proxima = () => {
    if (!ultima) {
      setJogo({ ...jogo, indice: jogo.indice + 1 });
      return;
    }
    void ctx.mudar((p) => registrarTentativaQuiz(p, jogo.quizId, jogo.respostas, agoraLocal()));
    setJogo({ ...jogo, terminado: true });
  };

  return (
    <div>
      <div className="mb-5 flex max-w-3xl items-center justify-between gap-4 sm:mb-6">
        <h3 className="min-w-0 font-serif text-lg font-semibold leading-snug">{quiz.titulo}</h3>
        <button type="button" className="alvo-toque -mr-2 shrink-0 rounded-md px-2 text-sm text-tinta-2 hover:text-tinta" onClick={() => setJogo(null)}>
          Sair da rodada
        </button>
      </div>
      <Pergunta
        key={`${jogo.quizId}:${q.id}`}
        q={q}
        numero={jogo.indice + 1}
        total={quiz.questoes.length}
        onResponder={responder}
        onProxima={proxima}
        ultima={ultima}
      />
    </div>
  );
}
