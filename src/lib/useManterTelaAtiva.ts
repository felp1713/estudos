import { useCallback, useEffect, useRef, useState } from "react";

const CHAVE = "estudos:manterTelaAtiva";

type WakeLockSentinelLike = EventTarget & { released: boolean; release: () => Promise<void> };
type WakeLockLike = { request: (tipo: "screen") => Promise<WakeLockSentinelLike> };

function wakeLock(): WakeLockLike | null {
  if (typeof navigator === "undefined") return null;
  return (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock ?? null;
}

function lerPreferencia(): boolean {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === null ? true : v === "1";
  } catch {
    return true;
  }
}

/**
 * Mantém a tela ativa (Screen Wake Lock API) para o screensaver/Wallpaper Engine
 * não entrar em modo de inatividade durante a leitura. Padrão: ligado.
 * O navegador solta o lock quando a aba fica oculta; ele é pedido de novo quando a aba volta.
 */
export function useManterTelaAtiva() {
  const suportado = wakeLock() !== null;
  const [ligado, setLigado] = useState<boolean>(lerPreferencia);
  const [ativo, setAtivo] = useState(false);
  const [recusado, setRecusado] = useState(false);
  const sentinela = useRef<WakeLockSentinelLike | null>(null);

  const pedir = useCallback(async () => {
    const wl = wakeLock();
    if (!wl || document.visibilityState !== "visible") return;
    if (sentinela.current && !sentinela.current.released) return;
    try {
      const s = await wl.request("screen");
      sentinela.current = s;
      setAtivo(true);
      setRecusado(false);
      s.addEventListener("release", () => {
        if (sentinela.current === s) sentinela.current = null;
        setAtivo(false);
      });
    } catch {
      setAtivo(false);
      setRecusado(true);
    }
  }, []);

  const soltar = useCallback(async () => {
    const s = sentinela.current;
    sentinela.current = null;
    setAtivo(false);
    try {
      await s?.release();
    } catch {
      /* já solto */
    }
  }, []);

  useEffect(() => {
    if (!suportado) return;
    if (!ligado) {
      void soltar();
      return;
    }
    void pedir();
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === "visible") void pedir();
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => document.removeEventListener("visibilitychange", aoMudarVisibilidade);
  }, [suportado, ligado, pedir, soltar]);

  useEffect(() => () => void sentinela.current?.release().catch(() => {}), []);

  const alternar = useCallback(() => {
    setLigado((v) => {
      const novo = !v;
      try {
        localStorage.setItem(CHAVE, novo ? "1" : "0");
      } catch {
        /* sem localStorage */
      }
      return novo;
    });
  }, []);

  return { suportado, ligado, ativo, recusado, alternar };
}
