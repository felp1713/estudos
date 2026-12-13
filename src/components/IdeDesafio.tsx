import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Clock, Code2, FlaskConical, Loader2, Play, RotateCcw, Terminal, X } from "lucide-react";
import type { ResultadoExecucao } from "../../shared/api";
import type { Desafio, LinguagemDesafio, StatusDesafio } from "../../shared/schemas";
import { executarDesafio, mostrarToast } from "../api";
import EditorCodigo from "./EditorCodigo";

const ROTULO_LINGUAGEM: Record<LinguagemDesafio, string> = {
  ruby: "Ruby",
  javascript: "JavaScript",
  typescript: "TypeScript",
};

type Props = {
  slug: string;
  desafio: Desafio;
  codigoSalvo?: string;
  statusAtual: StatusDesafio;
  onSalvarCodigo: (codigo: string) => void;
  onMudarStatus: (novo: StatusDesafio) => void;
};

export default function IdeDesafio({
  slug,
  desafio,
  codigoSalvo,
  statusAtual,
  onSalvarCodigo,
  onMudarStatus,
}: Props) {
  const linguagem = desafio.linguagem!;
  const codigoPadrao = desafio.codigoInicial ?? "";
  const [aba, setAba] = useState<"solucao" | "testes">("solucao");
  const [codigo, setCodigo] = useState<string>(() => codigoSalvo ?? codigoPadrao);
  const [salvando, setSalvando] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoExecucao | null>(null);

  const timerSalvar = useRef<number | null>(null);
  const ultimoSalvo = useRef<string>(codigoSalvo ?? codigoPadrao);
  const codigoRef = useRef<string>(codigo);
  codigoRef.current = codigo;
  const onSalvarRef = useRef(onSalvarCodigo);
  onSalvarRef.current = onSalvarCodigo;

  // Se o progresso vier atualizado do disco e o usuário não tiver edição pendente, acompanha.
  useEffect(() => {
    if (timerSalvar.current !== null) return;
    const externo = codigoSalvo ?? codigoPadrao;
    if (externo !== ultimoSalvo.current) {
      ultimoSalvo.current = externo;
      setCodigo(externo);
    }
  }, [codigoSalvo, codigoPadrao]);

  const gravarAgora = useCallback((valor: string) => {
    if (timerSalvar.current !== null) {
      window.clearTimeout(timerSalvar.current);
      timerSalvar.current = null;
    }
    setSalvando(false);
    if (valor !== ultimoSalvo.current) {
      ultimoSalvo.current = valor;
      onSalvarRef.current(valor);
    }
  }, []);

  // Ao desmontar (trocar de desafio/aba), descarrega qualquer edição pendente.
  useEffect(
    () => () => {
      if (timerSalvar.current !== null) {
        window.clearTimeout(timerSalvar.current);
        if (codigoRef.current !== ultimoSalvo.current) {
          onSalvarRef.current(codigoRef.current);
        }
      }
    },
    [],
  );

  const alterarCodigo = useCallback(
    (novo: string) => {
      setCodigo(novo);
      setSalvando(true);
      if (timerSalvar.current !== null) window.clearTimeout(timerSalvar.current);
      timerSalvar.current = window.setTimeout(() => {
        timerSalvar.current = null;
        setSalvando(false);
        if (novo !== ultimoSalvo.current) {
          ultimoSalvo.current = novo;
          onSalvarRef.current(novo);
        }
      }, 450);
    },
    [],
  );

  const rodarTestes = useCallback(async () => {
    if (rodando) return;
    const codigoAtual = codigoRef.current;
    gravarAgora(codigoAtual);
    setRodando(true);
    try {
      const res = await executarDesafio(slug, desafio.id, codigoAtual);
      setResultado(res);
      if (res.status === "ok" && statusAtual !== "resolvido") {
        onMudarStatus("resolvido");
        mostrarToast("Todos os testes passaram! Desafio marcado como resolvido.", "ok");
      } else if (res.status !== "ok" && statusAtual === "a-fazer") {
        onMudarStatus("tentando");
      }
    } catch (e) {
      mostrarToast((e as Error).message);
    } finally {
      setRodando(false);
    }
  }, [rodando, gravarAgora, slug, desafio.id, statusAtual, onMudarStatus]);

  const restaurarInicial = () => {
    if (codigo === codigoPadrao) return;
    if (!window.confirm("Descartar seu código atual e voltar para o código inicial do desafio?")) return;
    setAba("solucao");
    setCodigo(codigoPadrao);
    gravarAgora(codigoPadrao);
    setResultado(null);
  };

  const passados = resultado?.testes.filter((t) => t.passou).length ?? 0;
  const totalTestes = resultado?.testes.length ?? 0;

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-linha-forte bg-superficie shadow-[0_1px_0_var(--linha)]">
        {/* Barra superior do editor */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linha bg-afundado/65 px-3 py-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="Arquivos do desafio">
            <button
              type="button"
              role="tab"
              aria-selected={aba === "solucao"}
              onClick={() => setAba("solucao")}
              className={`alvo-toque inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                aba === "solucao" ? "bg-superficie text-tinta shadow-xs ring-1 ring-linha" : "text-tinta-2 hover:text-tinta"
              }`}
            >
              <Code2 size={14} aria-hidden />
              Solução
              <span className="rounded bg-afundado px-1.5 py-0.5 font-mono text-[0.68rem] font-normal text-tinta-2">
                {ROTULO_LINGUAGEM[linguagem]}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={aba === "testes"}
              onClick={() => setAba("testes")}
              className={`alvo-toque inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                aba === "testes" ? "bg-superficie text-tinta shadow-xs ring-1 ring-linha" : "text-tinta-2 hover:text-tinta"
              }`}
            >
              <FlaskConical size={14} aria-hidden />
              Testes
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-tinta-3 sm:inline" aria-live="polite">
              {salvando ? "Salvando…" : "Salvo"}
            </span>
            <button
              type="button"
              onClick={restaurarInicial}
              disabled={rodando || codigo === codigoPadrao}
              title="Voltar ao código inicial"
              className="botao px-2.5 py-1.5 text-xs"
            >
              <RotateCcw size={13} aria-hidden />
              <span className="max-sm:sr-only">Restaurar</span>
            </button>
            <button
              type="button"
              onClick={() => void rodarTestes()}
              disabled={rodando}
              className="botao botao-ok px-3 py-1.5 text-xs font-semibold"
            >
              {rodando ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Play size={14} aria-hidden />}
              {rodando ? "Rodando…" : "Rodar testes"}
              <span className="tecla">Ctrl+Enter</span>
            </button>
          </div>
        </div>

        {/* Área do CodeMirror */}
        {aba === "solucao" ? (
          <EditorCodigo
            valor={codigo}
            linguagem={linguagem}
            ariaLabel={`Editor de código (${ROTULO_LINGUAGEM[linguagem]})`}
            alturaMin="20rem"
            onMudar={alterarCodigo}
            onExecutar={() => void rodarTestes()}
          />
        ) : (
          <div>
            <p className="border-b border-linha bg-codigo px-3.5 py-1.5 text-xs text-tinta-3">
              Casos de teste executados ao clicar em “Rodar testes” (somente leitura).
            </p>
            <EditorCodigo
              valor={desafio.testesCodigo ?? ""}
              linguagem={linguagem}
              somenteLeitura
              ariaLabel="Código dos testes do desafio"
              alturaMin="20rem"
              onExecutar={() => void rodarTestes()}
            />
          </div>
        )}
      </div>

      {/* Painel de resultados dos testes e console */}
      {resultado && (
        <section aria-label="Resultado dos testes" className="overflow-hidden rounded-xl border border-linha-forte bg-superficie">
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 text-sm font-semibold ${
              resultado.status === "ok"
                ? "border-ok/30 bg-ok-fundo text-ok"
                : resultado.status === "timeout"
                  ? "border-aviso/30 bg-aviso-fundo text-aviso"
                  : "border-erro/30 bg-erro-fundo text-erro"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {resultado.status === "ok" ? (
                <>
                  <Check size={17} strokeWidth={2.5} aria-hidden />
                  Todos os {totalTestes} testes passaram
                </>
              ) : resultado.status === "falha" ? (
                <>
                  <X size={17} strokeWidth={2.5} aria-hidden />
                  {passados} de {totalTestes} testes passaram
                </>
              ) : resultado.status === "timeout" ? (
                <>
                  <Clock size={17} aria-hidden />
                  Tempo limite excedido
                </>
              ) : (
                <>
                  <AlertTriangle size={17} aria-hidden />
                  Erro ao executar o código
                </>
              )}
            </span>
            <span className="font-mono text-xs font-normal opacity-80 tabular-nums">{resultado.tempoMs} ms</span>
          </div>

          {resultado.erro && (
            <div className="border-b border-linha bg-codigo px-4 py-3">
              <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-erro">{resultado.erro}</pre>
            </div>
          )}

          {resultado.testes.length > 0 && (
            <ul className="divide-y divide-linha">
              {resultado.testes.map((t, i) => (
                <li key={i} className="px-4 py-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    {t.passou ? (
                      <Check size={16} strokeWidth={2.5} className="shrink-0 text-ok" aria-label="Passou" />
                    ) : (
                      <X size={16} strokeWidth={2.5} className="shrink-0 text-erro" aria-label="Falhou" />
                    )}
                    <span className={`font-medium ${t.passou ? "text-tinta" : "text-erro"}`}>{t.nome}</span>
                  </div>
                  {!t.passou && t.mensagem && (
                    <pre className="mt-2 overflow-x-auto rounded-lg border border-linha bg-codigo px-3 py-2 whitespace-pre-wrap font-mono text-xs leading-relaxed text-tinta-2">
                      {t.mensagem}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
          )}

          {(resultado.stdout || (resultado.stderr && !resultado.erro)) && (
            <div className="border-t border-linha bg-codigo px-4 py-3">
              <p className="mb-1.5 flex items-center gap-1.5 font-sans text-xs font-semibold text-tinta-2">
                <Terminal size={13} aria-hidden />
                Saída do console
              </p>
              {resultado.stdout && (
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-tinta">{resultado.stdout}</pre>
              )}
              {resultado.stderr && !resultado.erro && (
                <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-erro">{resultado.stderr}</pre>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
