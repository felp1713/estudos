import { Link, Navigate, NavLink, useParams } from "react-router";
import { ArrowLeft, BookOpen, CalendarClock, Layers, ListChecks, Route, SquareCode, type LucideIcon } from "lucide-react";
import { useAssunto, type ContextoAssunto } from "../api";
import { idsRevisaveis, percentualTrilha, type AssuntoCarregado } from "../../shared/api";
import { hojeLocal, itensVencidos } from "../../shared/revisao";
import AnelProgresso from "../components/AnelProgresso";
import AvisoErros from "../components/AvisoErros";
import { BotaoGlossario, GlossarioProvider } from "../components/Glossario";
import { dataCurta, diasEntre, plural, quandoRelativo } from "../lib/datas";
import Materiais from "./Materiais";
import Trilha from "./Trilha";
import Quiz from "./Quiz";
import Cartoes from "./Cartoes";
import Desafios from "./Desafios";
import Revisao from "./Revisao";

export type PropsAba = { a: AssuntoCarregado; ctx: ContextoAssunto; subrota?: string };

export const ABAS = [
  { id: "trilha", rotulo: "Trilha" },
  { id: "materiais", rotulo: "Materiais" },
  { id: "quiz", rotulo: "Quiz" },
  { id: "cartoes", rotulo: "Cartões" },
  { id: "desafios", rotulo: "Desafios" },
  { id: "revisao", rotulo: "Revisão" },
] as const;

/** Ícones da barra de abas do celular (no desktop as abas são só texto). */
const ICONES: Record<(typeof ABAS)[number]["id"], LucideIcon> = {
  trilha: Route,
  materiais: BookOpen,
  quiz: ListChecks,
  cartoes: Layers,
  desafios: SquareCode,
  revisao: CalendarClock,
};
export type IdAba = (typeof ABAS)[number]["id"];

export function abasDisponiveis(a: AssuntoCarregado): IdAba[] {
  const temQuiz = Object.keys(a.quizzes).length > 0;
  const temCartoes = (a.flashcards?.length ?? 0) > 0;
  const tem: Record<IdAba, boolean> = {
    trilha: (a.trilha?.modulos.length ?? 0) > 0,
    materiais: a.materiais.length > 0,
    quiz: temQuiz,
    cartoes: temCartoes,
    desafios: (a.desafios?.length ?? 0) > 0,
    revisao: temQuiz || temCartoes,
  };
  return ABAS.map((x) => x.id).filter((id) => tem[id]);
}

function vencidosHoje(a: AssuntoCarregado): number {
  return itensVencidos(a.progresso.revisao, idsRevisaveis(a), hojeLocal()).length;
}

/** Abas do assunto no rodapé, ao alcance do polegar. Só no celular. */
function BarraInferior({ slug, abas, aba, vencidos }: { slug: string; abas: IdAba[]; aba?: IdAba; vencidos: number }) {
  return (
    <nav
      aria-label="Seções do assunto"
      className="barra-inferior fixed inset-x-0 bottom-0 z-40 border-t border-linha bg-fundo/95 backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {ABAS.filter((x) => abas.includes(x.id)).map((x) => {
          const Icone = ICONES[x.id];
          const atual = aba === x.id;
          const badge = x.id === "revisao" && vencidos > 0;
          return (
            <li key={x.id} className="min-w-0 flex-1">
              <NavLink
                to={`/a/${slug}/${x.id}`}
                aria-current={atual ? "page" : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-medium leading-none ${
                  atual ? "text-tinta" : "text-tinta-3"
                }`}
              >
                {atual && <span aria-hidden className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-tinta" />}
                <span className="relative">
                  <Icone size={22} strokeWidth={atual ? 2.25 : 1.75} aria-hidden />
                  {badge && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-[1.1rem] rounded-full bg-aviso px-1 text-center text-[0.65rem] font-semibold leading-[1.1rem] text-superficie tabular-nums">
                      {vencidos}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate px-0.5">{x.rotulo}</span>
                {badge && <span className="sr-only">, {plural(vencidos, "vencida", "vencidas")}</span>}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PainelHoje({ a, slug }: { a: AssuntoCarregado; slug: string }) {
  const hoje = hojeLocal();
  const validos = idsRevisaveis(a);
  const vencidos = itensVencidos(a.progresso.revisao, validos, hoje).length;
  if (validos.size === 0) return null;

  if (vencidos > 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-aviso/30 bg-aviso-fundo px-4 py-3 sm:px-5 sm:py-3.5">
        <p className="text-aviso">
          <span className="font-semibold">Hoje:</span> {plural(vencidos, "revisão vencida", "revisões vencidas")}
        </p>
        <Link to={`/a/${slug}/revisao`} className="botao botao-primario">
          Revisar agora
        </Link>
      </div>
    );
  }

  const futuras = Object.entries(a.progresso.revisao)
    .filter(([k]) => validos.has(k))
    .map(([, e]) => e.proxima)
    .sort();
  return (
    <div className="rounded-lg border border-linha px-4 py-3 text-tinta-2 sm:px-5 sm:py-3.5">
      <span className="font-semibold text-tinta">Hoje:</span> nada para revisar.
      {futuras[0] && <> Próxima revisão {quandoRelativo(hoje, futuras[0])}.</>}
    </div>
  );
}

function Cabecalho({ a }: { a: AssuntoCarregado }) {
  const hoje = hojeLocal();
  const prazo = a.assunto?.prazo;
  const faltam = prazo ? diasEntre(hoje, prazo) : null;
  const pct = percentualTrilha(a);
  return (
    <header className="flex items-start gap-4 sm:gap-6">
      <div className="min-w-0 flex-1">
        <h1 className="font-serif text-[1.85rem] font-semibold leading-[1.15] tracking-tight [overflow-wrap:anywhere] sm:text-[2.5rem]">
          {a.assunto?.titulo ?? a.slug}
        </h1>
        {a.assunto?.objetivo && <p className="mt-3 max-w-[65ch] leading-relaxed text-tinta-2 sm:text-[1.05rem]">{a.assunto.objetivo}</p>}
        {(prazo || a.assunto?.nivel || (a.glossario?.length ?? 0) > 0) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-tinta-2">
            {prazo && (
              <span>
                Prazo <span className="font-medium text-tinta">{dataCurta(prazo)}</span>
                {faltam !== null && faltam >= 0 && <> (faltam {plural(faltam, "dia", "dias")})</>}
                {faltam !== null && faltam < 0 && <span className="text-erro"> (passou)</span>}
              </span>
            )}
            {a.assunto?.nivel && <span>Nível {a.assunto.nivel}</span>}
            <BotaoGlossario termos={a.glossario} />
          </div>
        )}
      </div>
      {a.trilha && (
        <>
          <span className="sm:hidden">
            <AnelProgresso valor={pct} tamanho={56} rotulo={`Trilha ${pct}% concluída`} />
          </span>
          <span className="hidden sm:inline-grid">
            <AnelProgresso valor={pct} tamanho={72} rotulo={`Trilha ${pct}% concluída`} />
          </span>
        </>
      )}
    </header>
  );
}

export default function Assunto() {
  const params = useParams();
  const slug = params.slug!;
  const [abaUrl, ...resto] = (params["*"] ?? "").split("/").filter(Boolean);
  const ctx = useAssunto(slug);
  const a = ctx.dados;

  if (ctx.erro && !a) {
    return (
      <div className="mx-auto max-w-3xl">
        <p role="alert" className="rounded-lg border border-erro/40 bg-erro-fundo px-4 py-3 text-erro">
          Não foi possível abrir “{slug}”: {ctx.erro}.
        </p>
        <Link to="/" className="mt-4 inline-flex items-center gap-1 text-sm text-tinta-2 hover:text-tinta">
          <ArrowLeft size={14} /> Voltar para os assuntos
        </Link>
      </div>
    );
  }
  if (!a) return <p className="text-tinta-3">Carregando…</p>;

  const abas = abasDisponiveis(a);
  const aba = (abaUrl ?? abas[0]) as IdAba | undefined;
  if (abaUrl && !abas.includes(abaUrl as IdAba) && abas.length > 0) return <Navigate to={`/a/${slug}`} replace />;

  const props: PropsAba = { a, ctx, subrota: resto.join("/") || undefined };

  return (
    <GlossarioProvider termos={a.glossario}>
      <div className="space-y-6">
        <Cabecalho a={a} />
        <AvisoErros slug={slug} erros={a.erros} progressoBloqueado={a.progressoBloqueado} />
        <PainelHoje a={a} slug={slug} />

        {abas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-linha-forte px-6 py-8 text-tinta-2">
            Este assunto ainda não tem trilha, materiais, quiz, cartões nem desafios. Peça ao Claude para criar o conteúdo.
          </p>
        ) : (
          <>
            <nav aria-label="Seções do assunto" className="-mx-5 hidden overflow-x-auto overflow-y-hidden border-b border-linha px-5 md:block">
              <ul className="flex gap-1">
                {ABAS.filter((x) => abas.includes(x.id)).map((x) => (
                  <li key={x.id}>
                    <NavLink
                      to={`/a/${slug}/${x.id}`}
                      className={() =>
                        `relative block whitespace-nowrap px-3 py-2.5 text-[0.95rem] font-medium transition-colors ${
                          aba === x.id
                            ? "text-tinta after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:bg-tinta"
                            : "text-tinta-2 hover:text-tinta"
                        }`
                      }
                      aria-current={aba === x.id ? "page" : undefined}
                    >
                      {x.rotulo}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <BarraInferior slug={slug} abas={abas} aba={aba} vencidos={vencidosHoje(a)} />
            <section className="pb-20 md:pb-0 md:pt-2">
              {aba === "trilha" && <Trilha {...props} />}
              {aba === "materiais" && <Materiais {...props} />}
              {aba === "quiz" && <Quiz {...props} />}
              {aba === "cartoes" && <Cartoes {...props} />}
              {aba === "desafios" && <Desafios {...props} />}
              {aba === "revisao" && <Revisao {...props} />}
            </section>
          </>
        )}
      </div>
    </GlossarioProvider>
  );
}
