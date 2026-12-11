import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Shuffle, X } from "lucide-react";
import { hojeLocal } from "../../shared/revisao";
import CartaoVirando from "../components/CartaoVirando";
import { registrarResposta } from "../lib/progresso";
import { dataCurta, plural } from "../lib/datas";
import type { PropsAba } from "./Assunto";

export function embaralhar<T>(lista: T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Botões Errei/Acertei com atalhos 1 e 2. */
export function BotoesAutoavaliacao({ onResponder, ativo }: { onResponder: (acertou: boolean) => void; ativo: boolean }) {
  useEffect(() => {
    if (!ativo) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      if (e.key === "1") onResponder(false);
      if (e.key === "2") onResponder(true);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ativo, onResponder]);

  return (
    <div className="flex justify-center gap-3">
      <button type="button" className="botao botao-erro flex-1 justify-center sm:min-w-32 sm:flex-none" disabled={!ativo} onClick={() => onResponder(false)}>
        <X size={16} aria-hidden /> Errei <span className="tecla">1</span>
      </button>
      <button type="button" className="botao botao-ok flex-1 justify-center sm:min-w-32 sm:flex-none" disabled={!ativo} onClick={() => onResponder(true)}>
        <Check size={16} aria-hidden /> Acertei <span className="tecla">2</span>
      </button>
    </div>
  );
}

export default function Cartoes({ a, ctx }: PropsAba) {
  const cartoes = a.flashcards ?? [];
  const modulosUsados = useMemo(() => [...new Set(cartoes.map((c) => c.modulo).filter((m): m is string => !!m))], [cartoes]);
  const nomeModulo = (id: string) => a.trilha?.modulos.find((m) => m.id === id)?.titulo ?? id;

  const [filtro, setFiltro] = useState<string>("");
  const [ordem, setOrdem] = useState<string[]>([]);
  const [indice, setIndice] = useState(0);
  const [virado, setVirado] = useState(false);
  const [placar, setPlacar] = useState({ acertos: 0, erros: 0 });

  const idsFiltrados = useMemo(
    () => cartoes.filter((c) => !filtro || c.modulo === filtro).map((c) => c.id),
    [cartoes, filtro],
  );
  const chaveFiltro = idsFiltrados.join("|");

  const reiniciar = useCallback(() => {
    setOrdem(embaralhar(idsFiltrados));
    setIndice(0);
    setVirado(false);
    setPlacar({ acertos: 0, erros: 0 });
  }, [chaveFiltro]);

  useEffect(reiniciar, [reiniciar]);

  const atual = cartoes.find((c) => c.id === ordem[indice]);
  const estado = atual ? a.progresso.revisao[`c:${atual.id}`] : undefined;
  const terminou = ordem.length > 0 && indice >= ordem.length;

  const virar = useCallback(() => setVirado((v) => !v), []);
  const responder = useCallback(
    (acertou: boolean) => {
      if (!atual || !virado) return;
      void ctx.mudar((p) => registrarResposta(p, `c:${atual.id}`, "cartoes", acertou, hojeLocal()));
      setPlacar((s) => (acertou ? { ...s, acertos: s.acertos + 1 } : { ...s, erros: s.erros + 1 }));
      setVirado(false);
      setIndice((i) => i + 1);
    },
    [atual, virado, ctx],
  );

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:mb-6">
        {modulosUsados.length > 0 ? (
          <label className="flex min-w-0 max-w-full items-center gap-2 text-sm">
            <span className="text-tinta-2">Módulo</span>
            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              className="alvo-toque min-w-0 max-w-full rounded-md border border-linha-forte bg-superficie px-2.5 py-1.5 text-base sm:max-w-xs sm:text-sm"
            >
              <option value="">Todos ({cartoes.length})</option>
              {modulosUsados.map((m) => (
                <option key={m} value={m}>
                  {nomeModulo(m)} ({cartoes.filter((c) => c.modulo === m).length})
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-4 text-sm">
          {!terminou && ordem.length > 0 && (
            <span className="tabular-nums text-tinta-2">
              {Math.min(indice + 1, ordem.length)} de {ordem.length}
            </span>
          )}
          <button type="button" onClick={reiniciar} className="alvo-toque -mr-2 inline-flex items-center gap-1.5 rounded-md px-2 text-tinta-2 hover:text-tinta">
            <Shuffle size={14} aria-hidden /> Embaralhar
          </button>
        </div>
      </div>

      {ordem.length === 0 && <p className="text-tinta-2">Nenhum cartão neste filtro.</p>}

      {terminou && (
        <div className="rounded-xl border border-linha bg-superficie px-5 py-7 text-center sm:px-7 sm:py-8">
          <h3 className="font-serif text-2xl font-semibold">Rodada de cartões concluída</h3>
          <p className="mt-2 text-tinta-2">
            <span className="font-medium text-ok">{plural(placar.acertos, "acerto", "acertos")}</span>
            {", "}
            <span className="font-medium text-erro">{plural(placar.erros, "erro", "erros")}</span>. Os erros voltam na revisão amanhã.
          </p>
          <button type="button" className="botao botao-primario mt-6" onClick={reiniciar}>
            <Shuffle size={16} aria-hidden /> Embaralhar de novo
          </button>
        </div>
      )}

      {atual && !terminou && (
        <div className="space-y-5">
          <CartaoVirando key={atual.id} frente={atual.frente} verso={atual.verso} virado={virado} onVirar={virar} />
          <p className="text-center text-sm text-tinta-3">
            {estado ? `Na revisão: próxima em ${dataCurta(estado.proxima)}` : "Cartão novo: entra na revisão depois desta resposta"}
          </p>
          <BotoesAutoavaliacao onResponder={responder} ativo={virado} />
          {!virado && <p className="text-center text-sm text-tinta-3">Tente lembrar a resposta antes de virar.</p>}
        </div>
      )}
    </div>
  );
}
