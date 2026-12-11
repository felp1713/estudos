import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { Check, ChevronDown, ExternalLink, FileText, Play, X } from "lucide-react";
import type { Licao, Modulo } from "../../shared/schemas";
import { hojeLocal } from "../../shared/revisao";
import Markdown from "../components/Markdown";
import { alternarModulo } from "../lib/progresso";
import { dataCurta } from "../lib/datas";
import type { PropsAba } from "./Assunto";

export function duracao(min?: number): string | null {
  if (!min) return null;
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export function extrairIdYoutube(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname === "www.youtube.com" || u.hostname === "youtube.com" || u.hostname === "m.youtube.com") {
      const id = u.searchParams.get("v");
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
  } catch {
    return null;
  }
  return null;
}

function LinhaLicao({ l, slug }: { l: Licao; slug: string }) {
  const [mostrarVideo, setMostrarVideo] = useState(false);
  const tempo = duracao(l.duracaoMin);
  const youtubeId = l.material ? null : extrairIdYoutube(l.url);
  const titulo = l.material ? (
    <Link to={`/a/${slug}/materiais/${l.material}`} className="inline-flex items-baseline gap-1.5 font-medium underline decoration-linha-forte underline-offset-4 hover:decoration-tinta">
      <FileText size={14} className="shrink-0 translate-y-0.5 text-tinta-3" aria-hidden />
      {l.titulo}
    </Link>
  ) : l.url ? (
    <a href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-baseline gap-1.5 font-medium underline decoration-linha-forte underline-offset-4 hover:decoration-tinta">
      {l.titulo}
      <ExternalLink size={13} className="shrink-0 translate-y-0.5 text-tinta-3" aria-label="(abre em nova aba)" />
    </a>
  ) : (
    <span className="font-medium">{l.titulo}</span>
  );
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0 flex-1">{titulo}</div>
        <div className="flex shrink-0 items-center gap-3">
          {youtubeId && (
            <button
              type="button"
              onClick={() => setMostrarVideo((v) => !v)}
              aria-expanded={mostrarVideo}
              className="alvo-toque inline-flex items-center gap-1 rounded-md border border-linha-forte px-2 py-0.5 text-xs font-medium text-tinta-2 transition-colors hover:border-tinta hover:text-tinta"
            >
              {mostrarVideo ? (
                <>
                  <X size={12} aria-hidden /> Fechar vídeo
                </>
              ) : (
                <>
                  <Play size={12} aria-hidden /> Assistir aqui
                </>
              )}
            </button>
          )}
          {tempo && (
            <span className="text-sm tabular-nums text-tinta-2">
              {tempo}
              {l.estimado && <span className="text-tinta-3" title="Duração estimada"> (est.)</span>}
            </span>
          )}
        </div>
      </div>
      <p className="mt-0.5 text-sm text-tinta-2">
        {l.fonte}
        {l.autor && <>, {l.autor}</>}
      </p>
      {(l.porque || l.pularSe) && (
        <dl className="mt-1.5 space-y-0.5 text-sm">
          {l.porque && (
            <div>
              <dt className="inline font-medium text-tinta">Por quê: </dt>
              <dd className="inline text-tinta-2">{l.porque}</dd>
            </div>
          )}
          {l.pularSe && (
            <div>
              <dt className="inline font-medium text-tinta">Pule se: </dt>
              <dd className="inline text-tinta-2">{l.pularSe}</dd>
            </div>
          )}
        </dl>
      )}
      {youtubeId && mostrarVideo && (
        <div className="mt-3 overflow-hidden rounded-lg border border-linha bg-fundo">
          <div className="aspect-video w-full">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={l.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </li>
  );
}

function ItemModulo({
  m,
  indice,
  ultimo,
  feito,
  concluidoEm,
  aberto,
  onAlternarAberto,
  onConcluir,
  slug,
}: {
  m: Modulo;
  indice: number;
  ultimo: boolean;
  feito: boolean;
  concluidoEm?: string;
  aberto: boolean;
  onAlternarAberto: () => void;
  onConcluir: () => void;
  slug: string;
}) {
  const tempo = duracao(m.duracaoMin);
  const rotuloDia = m.dia !== undefined ? `Dia ${m.dia}` : `Módulo ${indice + 1}`;
  return (
    <li className="relative grid scroll-mt-20 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 sm:gap-x-4" id={`modulo-${m.id}`}>
      {/* Espinha da linha do tempo */}
      {!ultimo && (
        <span aria-hidden className={`absolute left-[1.25rem] top-10 bottom-0 w-px -translate-x-1/2 ${feito ? "bg-ok" : "bg-linha-forte"}`} />
      )}
      <span
        aria-hidden
        className={`relative z-10 mt-1 grid h-10 w-10 place-items-center rounded-full border-2 text-sm font-semibold tabular-nums ${
          feito ? "border-ok bg-ok text-superficie" : "border-linha-forte bg-fundo text-tinta-2"
        }`}
      >
        {feito ? <Check size={18} strokeWidth={3} /> : (m.dia ?? indice + 1)}
      </span>

      <div className="pb-10">
        <button
          type="button"
          onClick={onAlternarAberto}
          aria-expanded={aberto}
          aria-controls={`conteudo-${m.id}`}
          className="group flex w-full items-start gap-3 rounded-md text-left"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm text-tinta-2">
              {rotuloDia}
              {tempo && <span className="ml-3">{tempo}</span>}
              {feito && (
                <span className="ml-2 rounded-full bg-ok-fundo px-2 py-0.5 text-xs font-medium text-ok">
                  concluído{concluidoEm && ` em ${dataCurta(concluidoEm)}`}
                </span>
              )}
            </p>
            <h3 className="mt-1 font-serif text-lg font-semibold leading-snug sm:text-xl group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
              {m.titulo}
            </h3>
            <p className="mt-1 max-w-[65ch] text-tinta-2">{m.resultado}</p>
          </div>
          <ChevronDown
            size={20}
            aria-hidden
            className={`mt-7 shrink-0 text-tinta-3 transition-transform ${aberto ? "rotate-180" : ""}`}
          />
        </button>

        {aberto && (
          <div
            id={`conteudo-${m.id}`}
            className="relative z-10 -ml-[3.25rem] mt-4 max-w-[72ch] space-y-6 rounded-lg border border-linha bg-superficie px-4 py-4 sm:ml-0 sm:px-5"
          >
            {m.licoes && m.licoes.length > 0 && (
              <section>
                <h4 className="text-sm font-semibold">Lições</h4>
                <ol className="divide-y divide-linha">
                  {m.licoes.map((l, i) => (
                    <LinhaLicao key={i} l={l} slug={slug} />
                  ))}
                </ol>
              </section>
            )}
            {m.praticaMd && (
              <section>
                <h4 className="mb-2 text-sm font-semibold">Prática</h4>
                <Markdown texto={m.praticaMd} compacto />
              </section>
            )}
            {m.checkpointMd && (
              <section className="border-l-2 border-linha-forte pl-4">
                <h4 className="mb-2 text-sm font-semibold">Checkpoint</h4>
                <Markdown texto={m.checkpointMd} compacto />
              </section>
            )}
            <div className="flex justify-end border-t border-linha pt-4">
              <button
                type="button"
                onClick={onConcluir}
                className={`${feito ? "botao" : "botao botao-ok"} w-full justify-center sm:w-auto`}
              >
                {feito ? (
                  "Reabrir módulo"
                ) : (
                  <>
                    <Check size={16} aria-hidden /> Concluir módulo
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export default function Trilha({ a, ctx }: PropsAba) {
  const modulos = a.trilha?.modulos ?? [];
  const { hash } = useLocation();
  const doHash = hash.startsWith("#modulo-") ? decodeURIComponent(hash.slice("#modulo-".length)) : undefined;
  const primeiroAberto = doHash ?? modulos.find((m) => !a.progresso.modulos[m.id]?.concluido)?.id;
  const [abertos, setAbertos] = useState<Set<string>>(() => new Set(primeiroAberto ? [primeiroAberto] : []));

  useEffect(() => {
    if (!doHash) return;
    setAbertos((s) => new Set(s).add(doHash));
    document.getElementById(`modulo-${doHash}`)?.scrollIntoView({ block: "start" });
  }, [doHash]);

  const alternarAberto = (id: string) =>
    setAbertos((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <ol className="max-w-3xl pt-2">
      {modulos.map((m, i) => {
        const estado = a.progresso.modulos[m.id];
        return (
          <ItemModulo
            key={m.id}
            m={m}
            indice={i}
            ultimo={i === modulos.length - 1}
            feito={!!estado?.concluido}
            concluidoEm={estado?.concluidoEm}
            aberto={abertos.has(m.id)}
            onAlternarAberto={() => alternarAberto(m.id)}
            onConcluir={() => void ctx.mudar((p) => alternarModulo(p, m.id, hojeLocal()))}
            slug={a.slug}
          />
        );
      })}
    </ol>
  );
}
