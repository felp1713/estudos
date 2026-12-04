import { Link, Navigate, NavLink, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { useAssunto, type ContextoAssunto } from "../api";
import { idsRevisaveis, percentualTrilha, type AssuntoCarregado } from "../../shared/api";
import { hojeLocal, itensVencidos } from "../../shared/revisao";
import AnelProgresso from "../components/AnelProgresso";
import AvisoErros from "../components/AvisoErros";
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

function PainelHoje({ a, slug }: { a: AssuntoCarregado; slug: string }) {
  const hoje = hojeLocal();
  const validos = idsRevisaveis(a);
  const vencidos = itensVencidos(a.progresso.revisao, validos, hoje).length;
  if (validos.size === 0) return null;

  if (vencidos > 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-aviso/30 bg-aviso-fundo px-5 py-3.5">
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
    <div className="rounded-lg border border-linha px-5 py-3.5 text-tinta-2">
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
    <header className="flex items-start gap-6">
      <div className="min-w-0 flex-1">
        <h1 className="font-serif text-[2.1rem] font-semibold leading-[1.15] tracking-tight sm:text-[2.5rem]">
          {a.assunto?.titulo ?? a.slug}
        </h1>
        {a.assunto?.objetivo && <p className="mt-3 max-w-[65ch] text-[1.05rem] leading-relaxed text-tinta-2">{a.assunto.objetivo}</p>}
        {(prazo || a.assunto?.nivel) && (
          <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta-2">
            {prazo && (
              <span>
                Prazo <span className="font-medium text-tinta">{dataCurta(prazo)}</span>
                {faltam !== null && faltam >= 0 && <> (faltam {plural(faltam, "dia", "dias")})</>}
                {faltam !== null && faltam < 0 && <span className="text-erro"> (passou)</span>}
              </span>
            )}
            {a.assunto?.nivel && <span>Nível {a.assunto.nivel}</span>}
          </p>
        )}
      </div>
      {a.trilha && <AnelProgresso valor={pct} tamanho={72} rotulo={`Trilha ${pct}% concluída`} />}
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
          <nav aria-label="Seções do assunto" className="-mx-5 overflow-x-auto overflow-y-hidden border-b border-linha px-5">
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
          <section className="pt-2">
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
  );
}
