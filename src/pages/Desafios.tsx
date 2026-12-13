import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, Copy, Pause, Play, RotateCcw } from "lucide-react";
import type { Desafio, StatusDesafio } from "../../shared/schemas";
import { mostrarToast } from "../api";
import IdeDesafio from "../components/IdeDesafio";
import Markdown from "../components/Markdown";
import { atualizarDesafio } from "../lib/progresso";
import type { PropsAba } from "./Assunto";

const DIFICULDADE: Record<Desafio["dificuldade"], { rotulo: string; classe: string }> = {
  facil: { rotulo: "Fácil", classe: "text-ok" },
  medio: { rotulo: "Médio", classe: "text-aviso" },
  dificil: { rotulo: "Difícil", classe: "text-erro" },
};

const STATUS: { id: StatusDesafio; rotulo: string; classe: string }[] = [
  { id: "a-fazer", rotulo: "A fazer", classe: "text-tinta-2" },
  { id: "tentando", rotulo: "Tentando", classe: "text-aviso" },
  { id: "resolvido", rotulo: "Resolvido", classe: "text-ok" },
];

function rotuloStatus(s?: StatusDesafio) {
  return STATUS.find((x) => x.id === (s ?? "a-fazer"))!;
}

/** 12.5 minutos → "12:30" */
function relogio(minutos: number): string {
  const total = Math.floor(minutos * 60);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function minutosArredondados(m: number): number {
  return Math.round(m * 10) / 10;
}

function Lista({ a }: PropsAba) {
  const desafios = a.desafios ?? [];
  const feitos = desafios.filter((d) => a.progresso.desafios[d.id]?.status === "resolvido").length;
  return (
    <div>
      <p className="mb-5 text-sm text-tinta-2">
        {feitos} de {desafios.length} resolvidos. Resolva direto na IDE do desafio (ou no seu editor) e registre aqui o status, o tempo e as notas.
      </p>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {desafios.map((d, i) => {
          const p = a.progresso.desafios[d.id];
          const st = rotuloStatus(p?.status);
          const dif = DIFICULDADE[d.dificuldade];
          return (
            <li key={d.id}>
              <Link
                to={`/a/${a.slug}/desafios/${d.id}`}
                className={`flex h-full flex-col rounded-lg border bg-superficie px-4 py-3.5 hover:border-tinta-2 ${
                  p?.status === "resolvido" ? "border-ok/40" : "border-linha"
                }`}
              >
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="tabular-nums text-tinta-3">{i + 1}</span>
                  <span className={`font-medium ${st.classe}`}>{st.rotulo}</span>
                </div>
                <h3 className="mt-1 font-serif text-lg font-semibold leading-snug">{d.titulo}</h3>
                <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-sm">
                  <span className={`font-medium ${dif.classe}`}>{dif.rotulo}</span>
                  {d.linguagem && (
                    <span className="rounded bg-afundado px-1.5 py-0.5 font-mono text-xs text-tinta-2">{d.linguagem}</span>
                  )}
                  {d.tempoMin && <span className="text-tinta-2">meta {d.tempoMin} min</span>}
                  {p?.tempoMin ? <span className="tabular-nums text-tinta-2">gasto {relogio(p.tempoMin)}</span> : null}
                </p>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Cronometro({ salvoMin, metaMin, onSomar, onZerar, onIniciar }: { salvoMin: number; metaMin?: number; onSomar: (min: number) => void; onZerar: () => void; onIniciar: () => void }) {
  const [inicio, setInicio] = useState<number | null>(null);
  const [agora, setAgora] = useState(Date.now());
  const somar = useRef(onSomar);
  somar.current = onSomar;
  const inicioRef = useRef(inicio);
  inicioRef.current = inicio;

  useEffect(() => {
    if (inicio === null) return;
    const t = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(t);
  }, [inicio]);

  // Saiu da tela com o cronômetro rodando: guarda o tempo corrido.
  useEffect(
    () => () => {
      if (inicioRef.current !== null) somar.current((Date.now() - inicioRef.current) / 60000);
    },
    [],
  );

  const correndoMin = inicio === null ? 0 : Math.max(0, agora - inicio) / 60000;
  const totalMin = salvoMin + correndoMin;
  const passou = metaMin !== undefined && totalMin > metaMin;

  const iniciar = () => {
    setAgora(Date.now());
    setInicio(Date.now());
    onIniciar();
  };
  const pausar = () => {
    if (inicio !== null) onSomar((Date.now() - inicio) / 60000);
    setInicio(null);
  };
  const zerar = () => {
    if (!window.confirm("Zerar o tempo registrado deste desafio?")) return;
    setInicio(null);
    onZerar();
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-linha bg-superficie px-4 py-3 shadow-[0_4px_12px_-8px_rgb(0_0_0/0.25)] sm:px-5 sm:py-4 md:shadow-none">
      <div>
        <p className="text-sm text-tinta-2 max-sm:sr-only">Tempo</p>
        <p className={`font-mono text-[1.75rem] font-medium leading-tight tabular-nums sm:text-3xl ${passou ? "text-aviso" : ""}`} aria-live="off">
          {relogio(totalMin)}
        </p>
        {metaMin !== undefined && <p className="text-xs text-tinta-3">meta {metaMin} min{passou && ", passou da meta"}</p>}
      </div>
      <div className="ml-auto flex gap-2">
        {inicio === null ? (
          <button type="button" className="botao botao-primario" onClick={iniciar}>
            <Play size={16} aria-hidden /> {salvoMin > 0 ? "Continuar" : "Iniciar"}
          </button>
        ) : (
          <button type="button" className="botao" onClick={pausar}>
            <Pause size={16} aria-hidden /> Pausar
          </button>
        )}
        <button type="button" className="botao" onClick={zerar} disabled={totalMin === 0} aria-label="Zerar tempo">
          <RotateCcw size={16} aria-hidden /> <span className="max-sm:hidden">Zerar</span>
        </button>
      </div>
    </div>
  );
}

function Detalhe({ a, ctx, d }: PropsAba & { d: Desafio }) {
  const p = a.progresso.desafios[d.id] ?? {};
  const status = p.status ?? "a-fazer";
  const [notas, setNotas] = useState(p.notasMd ?? "");
  const dif = DIFICULDADE[d.dificuldade];

  // Se as notas mudarem no disco (outra aba), acompanha enquanto o campo não está sendo editado.
  const editando = useRef(false);
  useEffect(() => {
    if (!editando.current) setNotas(p.notasMd ?? "");
  }, [p.notasMd]);

  const mudar = (patch: Parameters<typeof atualizarDesafio>[2]) => void ctx.mudar((pp) => atualizarDesafio(pp, d.id, patch));

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(d.arquivoLocal ?? "");
      mostrarToast("Caminho copiado.", "ok");
    } catch {
      mostrarToast("Não foi possível copiar. Selecione o caminho e copie à mão.");
    }
  };

  const temIde = Boolean(d.linguagem && d.testesCodigo);

  const blocoEnunciado = (
    <>
      <section className="mt-6 lg:mt-0">
        <Markdown texto={d.enunciadoMd} />
      </section>
      {d.exemplosMd && (
        <section className="mt-6">
          <h4 className="mb-2 font-semibold">Exemplos</h4>
          <Markdown texto={d.exemplosMd} compacto />
        </section>
      )}

      {d.arquivoLocal && !temIde && (
        <section className="mt-6">
          <h4 className="mb-2 font-semibold">Arquivo para resolver</h4>
          <div className="flex items-center gap-2 rounded-lg border border-linha bg-codigo px-3 py-2">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-sm">{d.arquivoLocal}</code>
            <button type="button" className="botao shrink-0 px-2.5 py-1.5" onClick={copiar} aria-label="Copiar caminho">
              <Copy size={14} aria-hidden /> Copiar
            </button>
          </div>
        </section>
      )}

      <div className="mt-6 space-y-3">
        {d.dicaMd && (
          <details className="group rounded-lg border border-linha bg-superficie px-4 py-3 sm:px-5">
            <summary className="-my-3 cursor-pointer py-3 font-medium">Ver dica</summary>
            <div className="mt-3">
              <Markdown texto={d.dicaMd} compacto />
            </div>
          </details>
        )}
        {d.solucaoMd && (
          <details className="rounded-lg border border-linha bg-superficie px-4 py-3 sm:px-5">
            <summary className="-my-3 cursor-pointer py-3 font-medium">Ver solução</summary>
            <div className="mt-3">
              <Markdown texto={d.solucaoMd} compacto />
            </div>
          </details>
        )}
      </div>

      <section className="mt-8">
        <label htmlFor={`notas-${d.id}`} className="mb-1.5 block font-semibold">
          Notas
        </label>
        <textarea
          id={`notas-${d.id}`}
          value={notas}
          onFocus={() => (editando.current = true)}
          onChange={(e) => setNotas(e.target.value)}
          onBlur={() => {
            editando.current = false;
            if (notas !== (p.notasMd ?? "")) mudar({ notasMd: notas });
          }}
          rows={5}
          placeholder="O que travou, o que aprendeu, o que fazer diferente. Salva quando você sai do campo."
          className="w-full rounded-lg border border-linha-forte bg-superficie px-4 py-3 font-mono text-base leading-relaxed outline-none focus:border-tinta sm:text-sm"
        />
      </section>
    </>
  );

  return (
    <div className={temIde ? "max-w-6xl" : "max-w-3xl"}>
      <Link to={`/a/${a.slug}/desafios`} className="alvo-toque inline-flex items-center gap-1 text-sm text-tinta-2 hover:text-tinta">
        <ArrowLeft size={14} aria-hidden /> Todos os desafios
      </Link>
      <h3 className="mt-2 font-serif text-[1.6rem] font-semibold leading-tight sm:mt-3 sm:text-[1.9rem]">{d.titulo}</h3>
      <p className="mt-1 flex flex-wrap items-center gap-4 text-sm">
        <span className={`font-medium ${dif.classe}`}>{dif.rotulo}</span>
        {d.linguagem && <span className="rounded bg-afundado px-2 py-0.5 font-mono text-xs text-tinta-2">{d.linguagem}</span>}
        {d.tempoMin && <span className="text-tinta-2">meta {d.tempoMin} min</span>}
      </p>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <fieldset className="w-full sm:w-auto">
          <legend className="mb-1.5 text-sm text-tinta-2">Status</legend>
          <div className="flex rounded-md border border-linha-forte bg-superficie p-0.5 sm:inline-flex">
            {STATUS.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={status === s.id}
                onClick={() => mudar({ status: s.id })}
                className={`alvo-toque flex-1 rounded px-3 py-1.5 text-sm font-medium sm:flex-none ${status === s.id ? `bg-afundado ${s.classe}` : "text-tinta-2 hover:text-tinta"}`}
              >
                {s.rotulo}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      {/* No celular o cronômetro gruda sob o cabeçalho enquanto você lê o enunciado. */}
      <div className="sticky top-16 z-20 mt-5 md:static">
        <Cronometro
          salvoMin={p.tempoMin ?? 0}
          metaMin={d.tempoMin}
          onIniciar={() => {
            if (status === "a-fazer") mudar({ status: "tentando" });
          }}
          onSomar={(min) => void ctx.mudar((pp) => atualizarDesafio(pp, d.id, { tempoMin: minutosArredondados((pp.desafios[d.id]?.tempoMin ?? 0) + min) }))}
          onZerar={() => mudar({ tempoMin: 0 })}
        />
      </div>

      {temIde ? (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)]">
          <div className="min-w-0">{blocoEnunciado}</div>
          <div className="min-w-0 lg:sticky lg:top-20">
            <IdeDesafio
              slug={a.slug}
              desafio={d}
              codigoSalvo={p.codigo}
              statusAtual={status}
              onSalvarCodigo={(codigo) => mudar({ codigo })}
              onMudarStatus={(novo) => mudar({ status: novo })}
            />
          </div>
        </div>
      ) : (
        blocoEnunciado
      )}
    </div>
  );
}

export default function Desafios(props: PropsAba) {
  const d = props.subrota ? props.a.desafios?.find((x) => x.id === props.subrota) : undefined;
  if (props.subrota && !d) {
    return (
      <p className="text-tinta-2">
        Desafio não encontrado.{" "}
        <Link to={`/a/${props.a.slug}/desafios`} className="underline underline-offset-4">
          Ver todos
        </Link>
      </p>
    );
  }
  return d ? <Detalhe key={d.id} {...props} d={d} /> : <Lista {...props} />;
}
