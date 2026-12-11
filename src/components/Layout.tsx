import type { ReactNode } from "react";
import { Link } from "react-router";
import { Monitor, MonitorOff, X } from "lucide-react";
import { fecharToast, useToasts } from "../api";
import { useManterTelaAtiva } from "../lib/useManterTelaAtiva";

function ToggleTelaAtiva() {
  const { suportado, ligado, ativo, recusado, alternar } = useManterTelaAtiva();
  const titulo = !suportado
    ? "Navegador não suporta"
    : ligado
      ? ativo
        ? "A tela não vai apagar enquanto esta aba estiver visível"
        : recusado
          ? "Ligado, mas o navegador recusou manter a tela ativa (use Chrome ou Edge)"
          : "Ligado; aguardando a aba ficar visível"
      : "Desligado: o sistema pode apagar a tela ou iniciar o protetor";
  const on = suportado && ligado;
  const Icone = on ? Monitor : MonitorOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={!suportado}
      onClick={alternar}
      title={titulo}
      className="alvo-toque -mr-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-tinta-2 hover:text-tinta disabled:opacity-50"
    >
      <Icone size={16} aria-hidden />
      <span className="hidden sm:inline">Manter tela ativa</span>
      <span
        aria-hidden
        className={`relative inline-block h-[18px] w-8 rounded-full border transition-colors ${
          on ? "border-ok bg-ok" : "border-linha-forte bg-afundado"
        }`}
      >
        <span
          className={`absolute top-[2px] h-3 w-3 rounded-full bg-superficie shadow-sm transition-[left] ${
            on ? "left-[16px]" : "left-[2px]"
          }`}
        />
      </span>
    </button>
  );
}

function Toasts() {
  const lista = useToasts();
  return (
    <div
      className="area-toasts pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(26rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
    >
      {lista.map((t) => (
        <div
          key={t.id}
          role={t.tipo === "erro" ? "alert" : "status"}
          className={`toast pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            t.tipo === "erro" ? "border-erro/40 bg-erro-fundo text-erro" : "border-ok/40 bg-ok-fundo text-ok"
          }`}
        >
          <span className="flex-1">{t.texto}</span>
          <button
            type="button"
            onClick={() => fecharToast(t.id)}
            aria-label="Fechar aviso"
            className="-m-2 grid size-9 shrink-0 place-items-center opacity-70 hover:opacity-100"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-linha bg-fundo/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-5">
          <Link to="/" className="alvo-toque -ml-1 flex items-center px-1 font-serif text-lg font-semibold tracking-tight">
            Estudos
          </Link>
          <ToggleTelaAtiva />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-5 sm:pt-8">{children}</main>
      <Toasts />
    </div>
  );
}
