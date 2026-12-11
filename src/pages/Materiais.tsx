import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router";
import { ChevronLeft, ChevronRight, ListTree, X } from "lucide-react";
import { buscarMaterial } from "../api";
import Markdown, { titulosDe } from "../components/Markdown";
import type { PropsAba } from "./Assunto";

type Titulo = ReturnType<typeof titulosDe>[number];

function ListaMateriais({ a, atualId, gaveta = false }: { a: PropsAba["a"]; atualId: string; gaveta?: boolean }) {
  return (
    <ol className={gaveta ? "space-y-0.5" : "flex flex-col gap-1"}>
      {a.materiais.map((m, i) => (
        <li key={m.id}>
          <Link
            to={`/a/${a.slug}/materiais/${m.id}`}
            aria-current={m.id === atualId ? "page" : undefined}
            className={`flex gap-2.5 rounded-md px-3 text-sm leading-snug ${gaveta ? "min-h-11 items-center py-2.5" : "py-2"} ${
              m.id === atualId ? "bg-superficie font-medium text-tinta ring-1 ring-linha" : "text-tinta-2 hover:text-tinta"
            }`}
          >
            <span className="tabular-nums text-tinta-3">{i + 1}</span>
            <span>{m.titulo}</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

function ListaTitulos({ titulos, gaveta = false }: { titulos: Titulo[]; gaveta?: boolean }) {
  return (
    <ul className={`border-l border-linha text-sm ${gaveta ? "" : "space-y-1.5"}`}>
      {titulos.map((t) => (
        <li key={t.id} className={t.nivel === 3 ? "pl-6" : "pl-3"}>
          <a
            href={`#${t.id}`}
            className={`block leading-snug text-tinta-2 hover:text-tinta ${gaveta ? "flex min-h-11 items-center py-1.5" : ""}`}
          >
            {t.texto}
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Abaixo de lg o índice não cabe ao lado do texto: vira uma barra fixa no topo
 * que abre uma gaveta de baixo para cima com os materiais e as seções da página.
 */
function GavetaIndice({ a, atualId, titulos }: { a: PropsAba["a"]; atualId: string; titulos: Titulo[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const posicao = a.materiais.findIndex((m) => m.id === atualId);
  const atual = a.materiais[posicao];

  // Trocou de material: fecha a gaveta.
  useEffect(() => ref.current?.close(), [atualId]);

  return (
    <div className="sticky top-14 z-30 -mx-4 border-b border-linha bg-fundo/95 px-4 py-2 backdrop-blur sm:-mx-5 sm:px-5 lg:hidden">
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-haspopup="dialog"
        className="flex min-h-11 w-full items-center gap-3 rounded-md text-left"
      >
        <ListTree size={18} className="shrink-0 text-tinta-2" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-tinta-3 tabular-nums">
            Material {posicao + 1} de {a.materiais.length}
          </span>
          <span className="block truncate text-sm font-medium">{atual?.titulo}</span>
        </span>
        <span className="shrink-0 text-sm text-tinta-2">Índice</span>
      </button>

      <dialog
        ref={ref}
        aria-label="Índice dos materiais"
        onClick={(e) => {
          // Toque fora do painel ou em qualquer link: fecha.
          if (e.target === ref.current || (e.target as Element).closest("a")) ref.current?.close();
        }}
        className="gaveta m-0 mt-auto max-h-[85dvh] w-full max-w-none sm:mx-auto sm:max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border-t border-linha bg-fundo p-0 text-tinta backdrop:bg-black/45"
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-linha bg-fundo px-4 py-2">
          <p className="font-semibold">Índice</p>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Fechar índice"
            className="-mr-2 grid size-11 place-items-center rounded-md text-tinta-2 hover:text-tinta"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="space-y-6 px-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
          <section>
            <h2 className="mb-1 px-3 text-sm font-semibold text-tinta-2">Materiais</h2>
            <ListaMateriais a={a} atualId={atualId} gaveta />
          </section>
          {titulos.length > 1 && (
            <section className="px-3">
              <h2 className="mb-1 text-sm font-semibold text-tinta-2">Nesta página</h2>
              <ListaTitulos titulos={titulos} gaveta />
            </section>
          )}
        </div>
      </dialog>
    </div>
  );
}

/** Anterior / próximo no fim do texto: no celular é o caminho natural para seguir lendo. */
function NavegacaoVizinhos({ a, atualId }: { a: PropsAba["a"]; atualId: string }) {
  const i = a.materiais.findIndex((m) => m.id === atualId);
  const anterior = a.materiais[i - 1];
  const proximo = a.materiais[i + 1];
  if (!anterior && !proximo) return null;
  const classe = "flex min-h-11 min-w-0 flex-1 flex-col justify-center rounded-lg border border-linha bg-superficie px-4 py-3 hover:border-tinta-2";
  return (
    <nav aria-label="Outros materiais" className="mt-12 flex gap-3 border-t border-linha pt-6">
      {anterior ? (
        <Link to={`/a/${a.slug}/materiais/${anterior.id}`} className={classe}>
          <span className="flex items-center gap-1 text-xs text-tinta-3">
            <ChevronLeft size={14} aria-hidden /> Anterior
          </span>
          <span className="mt-0.5 truncate text-sm font-medium">{anterior.titulo}</span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
      {proximo ? (
        <Link to={`/a/${a.slug}/materiais/${proximo.id}`} className={`${classe} items-end text-right`}>
          <span className="flex items-center gap-1 text-xs text-tinta-3">
            Próximo <ChevronRight size={14} aria-hidden />
          </span>
          <span className="mt-0.5 max-w-full truncate text-sm font-medium">{proximo.titulo}</span>
        </Link>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}

export default function Materiais({ a, ctx, subrota }: PropsAba) {
  const atualId = subrota;
  const atual = a.materiais.find((m) => m.id === atualId);
  const [md, setMd] = useState<{ id: string; texto: string } | null>(null);
  const [erro, setErro] = useState<string>();

  useEffect(() => {
    if (!atual) return;
    let vivo = true;
    setErro(undefined);
    buscarMaterial(a.slug, atual.id)
      .then((texto) => vivo && setMd({ id: atual.id, texto }))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
    // ctx.versao: refaz o fetch quando o conteúdo muda no disco.
  }, [a.slug, atual?.id, atual?.arquivo, ctx.versao]);

  const titulos = useMemo(() => (md ? titulosDe(md.texto) : []), [md]);
  // Links entre materiais ("02-estudo.md") viram rotas do app.
  const resolverLink = (href: string) => {
    const nome = decodeURIComponent(href.split("#")[0]).replace(/^\.\//, "");
    const alvo = a.materiais.find((m) => m.arquivo === nome);
    return alvo ? `/a/${a.slug}/materiais/${alvo.id}` : null;
  };

  if (!atual) {
    if (a.materiais.length > 0) return <Navigate to={`/a/${a.slug}/materiais/${a.materiais[0].id}`} replace />;
    return null;
  }

  const pronto = !erro && md?.id === atual.id;

  return (
    <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)_12rem] lg:gap-8">
      <GavetaIndice a={a} atualId={atual.id} titulos={pronto ? titulos : []} />

      <nav aria-label="Materiais" className="hidden min-w-0 lg:sticky lg:top-20 lg:block lg:self-start">
        <ListaMateriais a={a} atualId={atual.id} />
      </nav>

      <article className="min-w-0 max-w-[72ch]">
        {erro && (
          <p role="alert" className="rounded-lg border border-erro/40 bg-erro-fundo px-4 py-3 text-sm text-erro">
            Não foi possível abrir “{atual.titulo}”: {erro}. Confira o arquivo materiais/{atual.arquivo}.
          </p>
        )}
        {!erro && md?.id !== atual.id && <p className="text-tinta-3">Carregando…</p>}
        {pronto && <Markdown texto={md.texto} resolverLink={resolverLink} />}
        {pronto && <NavegacaoVizinhos a={a} atualId={atual.id} />}
      </article>

      {titulos.length > 1 && pronto && (
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <p className="mb-2 text-sm font-semibold text-tinta">Nesta página</p>
          <ListaTitulos titulos={titulos} />
        </aside>
      )}
    </div>
  );
}
