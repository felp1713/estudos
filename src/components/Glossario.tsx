import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { BookText, Pin, Search, X } from "lucide-react";
import type { TermoGlossario } from "../../shared/schemas";
import { compilarGlossario, type GlossarioCompilado } from "../lib/glossario";
import Markdown from "./Markdown";

type EstadoCard = {
  termo: TermoGlossario;
  ancora: HTMLElement;
  fixado: boolean;
};

type AcoesGlossario = {
  entrarMouse: (id: string, el: HTMLElement) => void;
  sairMouse: () => void;
  alternarFixado: (id: string, el: HTMLElement) => void;
};

/** Contexto estático: só muda quando a lista de termos do assunto muda (evita re-renderizar o Markdown). */
const GlossarioCompiladoCtx = createContext<GlossarioCompilado | null>(null);

/** Contexto de ações estáveis (nunca muda de referência). */
const GlossarioAcoesCtx = createContext<AcoesGlossario>({
  entrarMouse: () => {},
  sairMouse: () => {},
  alternarFixado: () => {},
});

/** Contexto apenas do elemento atualmente ativo, para estilizar o termo aberto sem remontar a árvore. */
const GlossarioAtivoCtx = createContext<HTMLElement | null>(null);

export function useGlossarioCompilado() {
  return useContext(GlossarioCompiladoCtx);
}

/** Termo destacado no meio do texto Markdown. */
export function TermoDestacado({ id, children }: { id: string; children?: ReactNode }) {
  const compilado = useContext(GlossarioCompiladoCtx);
  const { entrarMouse, sairMouse, alternarFixado } = useContext(GlossarioAcoesCtx);
  const ativoAncora = useContext(GlossarioAtivoCtx);
  const ref = useRef<HTMLSpanElement>(null);
  const ignorarMouseAte = useRef(0);

  const termo = compilado?.porId.get(id);
  if (!termo) return <>{children}</>;

  const abertoAqui = ativoAncora !== null && ativoAncora === ref.current;

  return (
    <span
      ref={ref}
      role="button"
      tabIndex={0}
      aria-expanded={abertoAqui}
      aria-label={`Termo do glossário: ${termo.termo}`}
      data-ativo={abertoAqui ? "sim" : undefined}
      className="termo-glossario"
      onTouchStart={() => {
        // Evita que o navegador dispare mouseenter sintético logo após um toque no celular.
        ignorarMouseAte.current = Date.now() + 600;
      }}
      onMouseEnter={() => {
        if (Date.now() < ignorarMouseAte.current) return;
        if (ref.current) entrarMouse(id, ref.current);
      }}
      onMouseLeave={() => {
        if (Date.now() < ignorarMouseAte.current) return;
        sairMouse();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (ref.current) alternarFixado(id, ref.current);
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && ref.current) {
          e.preventDefault();
          e.stopPropagation();
          alternarFixado(id, ref.current);
        }
      }}
    >
      {children}
    </span>
  );
}

function CardFlutuante({
  estado,
  onEntrarCard,
  onSairCard,
  onFechar,
}: {
  estado: EstadoCard;
  onEntrarCard: () => void;
  onSairCard: () => void;
  onFechar: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; pronto: boolean }>({ top: 0, left: 0, pronto: false });

  const recalcular = useCallback(() => {
    const el = estado.ancora;
    const card = cardRef.current;
    if (!el || !card) return;
    if (!el.isConnected) {
      onFechar();
      return;
    }
    const r = el.getBoundingClientRect();
    const larguraCard = card.offsetWidth || 352;
    const alturaCard = card.offsetHeight || 140;
    const margem = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // No celular há a barra inferior fixa (~68px).
    const margemInferior = vw < 768 ? 80 : 12;

    let left = r.left + r.width / 2 - larguraCard / 2;
    left = Math.max(margem, Math.min(left, vw - larguraCard - margem));

    let top = r.top - alturaCard - 10;
    if (top < margem) {
      top = r.bottom + 10;
    }
    if (top + alturaCard > vh - margemInferior) {
      top = Math.max(margem, vh - alturaCard - margemInferior);
    }

    setPos({ top, left, pronto: true });
  }, [estado.ancora, onFechar]);

  useLayoutEffect(() => {
    recalcular();
  }, [recalcular, estado.termo.id, estado.fixado]);

  useEffect(() => {
    const aoMudar = () => recalcular();
    window.addEventListener("scroll", aoMudar, true);
    window.addEventListener("resize", aoMudar);
    return () => {
      window.removeEventListener("scroll", aoMudar, true);
      window.removeEventListener("resize", aoMudar);
    };
  }, [recalcular]);

  return createPortal(
    <div
      ref={cardRef}
      role="dialog"
      aria-label={`Definição de ${estado.termo.termo}`}
      style={{
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        visibility: pos.pronto ? "visible" : "hidden",
      }}
      onMouseEnter={onEntrarCard}
      onMouseLeave={onSairCard}
      className="card-glossario fixed z-50 max-h-[65dvh] w-[22rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-xl border border-linha-forte bg-superficie px-4 py-3.5 text-tinta shadow-xl"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {estado.termo.categoria && (
            <span className="mb-0.5 inline-block rounded bg-afundado px-1.5 py-0.5 font-sans text-[0.68rem] font-semibold uppercase tracking-wide text-tinta-2">
              {estado.termo.categoria}
            </span>
          )}
          <p className="font-serif text-base font-semibold leading-snug text-tinta">{estado.termo.termo}</p>
        </div>
        {estado.fixado ? (
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar definição"
            className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-md text-tinta-2 hover:bg-afundado hover:text-tinta alvo-toque"
          >
            <X size={16} aria-hidden />
          </button>
        ) : (
          <span className="so-teclado inline-flex shrink-0 items-center gap-1 pt-0.5 font-sans text-[0.7rem] text-tinta-3">
            <Pin size={11} aria-hidden /> clique p/ fixar
          </span>
        )}
      </div>
      <div className="mt-2 border-t border-linha pt-2 font-sans text-sm leading-relaxed text-tinta-2">
        <Markdown texto={estado.termo.definicaoMd} compacto semGlossario className="!font-sans !text-[0.9rem] !leading-relaxed" />
      </div>
    </div>,
    document.body,
  );
}

export function GlossarioProvider({ termos, children }: { termos?: TermoGlossario[]; children: ReactNode }) {
  const compilado = useMemo(() => compilarGlossario(termos), [termos]);
  const compiladoRef = useRef(compilado);
  compiladoRef.current = compilado;

  const [estado, setEstado] = useState<EstadoCard | null>(null);
  const timerAbrir = useRef<number | null>(null);
  const timerFechar = useRef<number | null>(null);

  const limparTimers = useCallback(() => {
    if (timerAbrir.current !== null) {
      window.clearTimeout(timerAbrir.current);
      timerAbrir.current = null;
    }
    if (timerFechar.current !== null) {
      window.clearTimeout(timerFechar.current);
      timerFechar.current = null;
    }
  }, []);

  const fechar = useCallback(() => {
    limparTimers();
    setEstado(null);
  }, [limparTimers]);

  useEffect(() => () => limparTimers(), [limparTimers]);

  // Fecha com Esc ou clique/toque fora quando estiver aberto.
  useEffect(() => {
    if (!estado) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    const aoClicarFora = (e: PointerEvent) => {
      const alvo = e.target as Element | null;
      if (!alvo) return;
      if (alvo.closest(".card-glossario") || alvo.closest(".termo-glossario")) return;
      fechar();
    };
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("pointerdown", aoClicarFora);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("pointerdown", aoClicarFora);
    };
  }, [estado, fechar]);

  const entrarMouse = useCallback((id: string, el: HTMLElement) => {
    const termo = compiladoRef.current?.porId.get(id);
    if (!termo) return;
    if (timerFechar.current !== null) {
      window.clearTimeout(timerFechar.current);
      timerFechar.current = null;
    }
    if (timerAbrir.current !== null) window.clearTimeout(timerAbrir.current);
    timerAbrir.current = window.setTimeout(() => {
      setEstado((atual) => {
        if (atual?.fixado) return atual;
        return { termo, ancora: el, fixado: false };
      });
    }, 50);
  }, []);

  const sairMouse = useCallback(() => {
    if (timerAbrir.current !== null) {
      window.clearTimeout(timerAbrir.current);
      timerAbrir.current = null;
    }
    if (timerFechar.current !== null) window.clearTimeout(timerFechar.current);
    timerFechar.current = window.setTimeout(() => {
      setEstado((atual) => (atual?.fixado ? atual : null));
    }, 180);
  }, []);

  const entrarCard = useCallback(() => {
    if (timerFechar.current !== null) {
      window.clearTimeout(timerFechar.current);
      timerFechar.current = null;
    }
  }, []);

  const alternarFixado = useCallback(
    (id: string, el: HTMLElement) => {
      const termo = compiladoRef.current?.porId.get(id);
      if (!termo) return;
      limparTimers();
      setEstado((atual) => {
        if (atual && atual.ancora === el && atual.fixado) return null;
        return { termo, ancora: el, fixado: true };
      });
    },
    [limparTimers],
  );

  const acoes = useMemo<AcoesGlossario>(
    () => ({ entrarMouse, sairMouse, alternarFixado }),
    [entrarMouse, sairMouse, alternarFixado],
  );

  return (
    <GlossarioCompiladoCtx.Provider value={compilado}>
      <GlossarioAcoesCtx.Provider value={acoes}>
        <GlossarioAtivoCtx.Provider value={estado?.ancora ?? null}>
          {children}
          {estado && <CardFlutuante estado={estado} onEntrarCard={entrarCard} onSairCard={sairMouse} onFechar={fechar} />}
        </GlossarioAtivoCtx.Provider>
      </GlossarioAcoesCtx.Provider>
    </GlossarioCompiladoCtx.Provider>
  );
}

/** Botão opcional no cabeçalho do assunto para consultar e pesquisar todos os termos do glossário. */
export function BotaoGlossario({ termos }: { termos?: TermoGlossario[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busca, setBusca] = useState("");

  if (!termos || termos.length === 0) return null;

  const q = busca.trim().toLowerCase();
  const filtrados = q
    ? termos.filter(
        (t) =>
          t.termo.toLowerCase().includes(q) ||
          t.categoria?.toLowerCase().includes(q) ||
          t.apelidos?.some((a) => a.toLowerCase().includes(q)) ||
          t.definicaoMd.toLowerCase().includes(q),
      )
    : termos;

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="inline-flex items-center gap-1.5 rounded-md border border-linha-forte bg-superficie px-2.5 py-1 text-xs font-medium text-tinta-2 transition-colors hover:border-tinta hover:text-tinta alvo-toque"
      >
        <BookText size={13} aria-hidden />
        Glossário ({termos.length})
      </button>

      <dialog
        ref={ref}
        aria-label="Glossário do assunto"
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close();
        }}
        className="gaveta m-0 mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border-t border-linha bg-fundo p-0 text-tinta backdrop:bg-black/45 sm:m-auto sm:max-w-xl sm:rounded-2xl sm:border"
      >
        <div className="sticky top-0 z-10 border-b border-linha bg-fundo px-4 py-3 sm:px-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-serif text-lg font-semibold">Glossário ({termos.length} termos)</p>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Fechar glossário"
              className="-mr-2 grid size-10 place-items-center rounded-md text-tinta-2 hover:text-tinta alvo-toque"
            >
              <X size={20} aria-hidden />
            </button>
          </div>
          <label className="mt-2.5 flex items-center gap-2 rounded-lg border border-linha-forte bg-superficie px-3 py-2 text-sm">
            <Search size={15} className="shrink-0 text-tinta-3" aria-hidden />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar termo (ex.: idempotência, DLQ, p95)…"
              className="w-full bg-transparent text-tinta placeholder:text-tinta-3 focus:outline-none"
            />
          </label>
        </div>

        <div className="divide-y divide-linha px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-5">
          {filtrados.length === 0 ? (
            <p className="py-8 text-center text-sm text-tinta-3">Nenhum termo encontrado para “{busca}”.</p>
          ) : (
            filtrados.map((t) => (
              <div key={t.id} className="py-3.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <p className="font-serif font-semibold text-tinta">{t.termo}</p>
                  {t.categoria && (
                    <span className="rounded bg-afundado px-1.5 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide text-tinta-2">
                      {t.categoria}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm text-tinta-2">
                  <Markdown texto={t.definicaoMd} compacto semGlossario className="!font-sans !text-sm !leading-relaxed" />
                </div>
              </div>
            ))
          )}
        </div>
      </dialog>
    </>
  );
}
