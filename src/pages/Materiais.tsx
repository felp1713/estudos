import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import { buscarMaterial } from "../api";
import Markdown, { titulosDe } from "../components/Markdown";
import type { PropsAba } from "./Assunto";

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

  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)_12rem]">
      <nav aria-label="Materiais" className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {a.materiais.map((m, i) => (
            <li key={m.id}>
              <Link
                to={`/a/${a.slug}/materiais/${m.id}`}
                aria-current={m.id === atual.id ? "page" : undefined}
                className={`flex gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm leading-snug lg:whitespace-normal ${
                  m.id === atual.id ? "bg-superficie font-medium text-tinta ring-1 ring-linha" : "text-tinta-2 hover:text-tinta"
                }`}
              >
                <span className="tabular-nums text-tinta-3">{i + 1}</span>
                <span>{m.titulo}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <article className="min-w-0 max-w-[72ch]">
        {erro && (
          <p role="alert" className="rounded-lg border border-erro/40 bg-erro-fundo px-4 py-3 text-sm text-erro">
            Não foi possível abrir “{atual.titulo}”: {erro}. Confira o arquivo materiais/{atual.arquivo}.
          </p>
        )}
        {!erro && md?.id !== atual.id && <p className="text-tinta-3">Carregando…</p>}
        {!erro && md?.id === atual.id && <Markdown texto={md.texto} resolverLink={resolverLink} />}
      </article>

      {titulos.length > 1 && md?.id === atual.id && (
        <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
          <p className="mb-2 text-sm font-semibold text-tinta">Nesta página</p>
          <ul className="space-y-1.5 border-l border-linha text-sm">
            {titulos.map((t) => (
              <li key={t.id} className={t.nivel === 3 ? "pl-6" : "pl-3"}>
                <a href={`#${t.id}`} className="block leading-snug text-tinta-2 hover:text-tinta">
                  {t.texto}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
