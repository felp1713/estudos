import { Link } from "react-router";
import { TriangleAlert } from "lucide-react";
import { useAssuntos } from "../api";
import AnelProgresso from "../components/AnelProgresso";
import { plural } from "../lib/datas";

export default function Inicio() {
  const { dados, erro } = useAssuntos();

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-[2rem] font-semibold leading-tight tracking-tight sm:text-[2.4rem]">Assuntos</h1>
      <p className="mt-2 text-tinta-2">Escolha por onde continuar.</p>

      {erro && (
        <p role="alert" className="mt-6 rounded-lg border border-erro/40 bg-erro-fundo px-4 py-3 text-sm text-erro">
          Não foi possível carregar os assuntos: {erro}. Confira se o container está rodando.
        </p>
      )}

      {dados === null && !erro && <p className="mt-10 text-tinta-3">Carregando…</p>}

      {dados?.length === 0 && (
        <div className="mt-10 rounded-lg border border-dashed border-linha-forte px-6 py-8 text-tinta-2">
          <p className="font-medium text-tinta">Nenhum assunto ainda.</p>
          <p className="mt-2">
            Abra um chat com o Claude neste projeto e diga “quero estudar …”. Ele cria a pasta em{" "}
            <code className="font-mono text-sm">conteudo/</code> e o assunto aparece aqui sozinho.
          </p>
        </div>
      )}

      {dados && dados.length > 0 && (
        <ul className="mt-8 divide-y divide-linha border-y border-linha">
          {dados.map((a) => (
            <li key={a.slug}>
              <Link
                to={`/a/${a.slug}`}
                className="group -mx-3 flex items-center gap-4 rounded-lg px-3 py-5 hover:bg-superficie sm:gap-5"
              >
                <div className="min-w-0 flex-1">
                  <h2 className="font-serif text-xl font-semibold leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                    {a.titulo}
                  </h2>
                  {a.objetivo && <p className="mt-1 line-clamp-2 text-[0.95rem] text-tinta-2">{a.objetivo}</p>}
                  <div className="mt-2.5 flex flex-wrap gap-2 text-sm">
                    {a.vencidosHoje > 0 ? (
                      <span className="rounded-full bg-aviso-fundo px-2.5 py-0.5 font-medium text-aviso">
                        {plural(a.vencidosHoje, "para revisar hoje", "para revisar hoje")}
                      </span>
                    ) : (
                      <span className="text-tinta-3">Nada para revisar hoje</span>
                    )}
                    {a.erros > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-erro-fundo px-2.5 py-0.5 font-medium text-erro">
                        <TriangleAlert size={14} aria-hidden />
                        {plural(a.erros, "problema no conteúdo", "problemas no conteúdo")}
                      </span>
                    )}
                  </div>
                </div>
                <AnelProgresso valor={a.percentualTrilha} rotulo={`Trilha ${a.percentualTrilha}% concluída`} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
