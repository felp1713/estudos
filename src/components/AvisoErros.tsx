import { TriangleAlert } from "lucide-react";
import type { ErroValidacao } from "../../shared/api";

export default function AvisoErros({
  slug,
  erros,
  progressoBloqueado,
}: {
  slug: string;
  erros: ErroValidacao[];
  progressoBloqueado: boolean;
}) {
  if (erros.length === 0) return null;
  return (
    <section role="alert" className="rounded-lg border border-erro/40 bg-erro-fundo px-4 py-4 text-erro [overflow-wrap:anywhere] sm:px-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <TriangleAlert size={18} aria-hidden />
        {erros.length === 1 ? "1 problema no conteúdo" : `${erros.length} problemas no conteúdo`}
      </h2>
      {progressoBloqueado && (
        <p className="mt-2 text-sm font-medium">
          O progresso não será salvo até o arquivo <code className="font-mono">progresso.json</code> ser corrigido. Nada do
          histórico foi apagado.
        </p>
      )}
      <ul className="mt-3 space-y-1.5 text-sm">
        {erros.map((e, i) => (
          <li key={i} className="leading-snug">
            <code className="font-mono text-[0.8rem]">
              conteudo/{slug}/{e.arquivo}
              {e.caminho && <> › {e.caminho}</>}
            </code>
            <span className="text-tinta">: {e.mensagem}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs opacity-80">
        Para ver os mesmos erros no terminal: <code className="font-mono">docker compose exec app npm run validar {slug}</code>
      </p>
    </section>
  );
}
