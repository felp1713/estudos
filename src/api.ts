import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { AssuntoCarregado, ResumoAssunto } from "../shared/api";
import type { Progresso } from "../shared/schemas";

/* ---------- Avisos rápidos (toasts) ---------- */
export type Toast = { id: number; texto: string; tipo: "erro" | "ok" };
let toasts: Toast[] = [];
let proximoToast = 1;
const ouvintesToast = new Set<() => void>();
const avisar = () => ouvintesToast.forEach((f) => f());

export function mostrarToast(texto: string, tipo: Toast["tipo"] = "erro") {
  const t = { id: proximoToast++, texto, tipo };
  toasts = [...toasts, t];
  avisar();
  setTimeout(() => fecharToast(t.id), tipo === "erro" ? 8000 : 3000);
}
export function fecharToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  avisar();
}
export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (f) => {
      ouvintesToast.add(f);
      return () => ouvintesToast.delete(f);
    },
    () => toasts,
  );
}

/* ---------- SSE: uma conexão compartilhada ---------- */
type OuvinteEvento = (slug: string) => void;
const ouvintesEvento = new Set<OuvinteEvento>();
let fonte: EventSource | null = null;

function garantirFonte() {
  if (fonte || typeof EventSource === "undefined") return;
  fonte = new EventSource("/api/eventos");
  fonte.onmessage = (ev) => {
    try {
      const { slug } = JSON.parse(ev.data) as { slug: string };
      ouvintesEvento.forEach((f) => f(slug));
    } catch {
      /* mensagem desconhecida */
    }
  };
}

/** Chama `cb` quando o conteúdo de um assunto muda no disco. */
export function useEventosConteudo(cb: OuvinteEvento) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    garantirFonte();
    const f: OuvinteEvento = (s) => ref.current(s);
    ouvintesEvento.add(f);
    return () => {
      ouvintesEvento.delete(f);
    };
  }, []);
}

async function buscarJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) {
    const corpo = await r.json().catch(() => ({}));
    throw new Error((corpo as { erro?: string }).erro ?? `erro ${r.status}`);
  }
  return r.json() as Promise<T>;
}

/* ---------- Hooks de dados ---------- */
export function useAssuntos(): { dados: ResumoAssunto[] | null; erro?: string } {
  const [estado, setEstado] = useState<{ dados: ResumoAssunto[] | null; erro?: string }>({ dados: null });
  const carregar = useCallback(() => {
    buscarJson<ResumoAssunto[]>("/api/assuntos")
      .then((dados) => setEstado({ dados }))
      .catch((e: Error) => setEstado((s) => ({ dados: s.dados, erro: e.message })));
  }, []);
  useEffect(carregar, [carregar]);
  useEventosConteudo(carregar);
  return estado;
}

export type ContextoAssunto = {
  dados: AssuntoCarregado | null;
  erro?: string;
  /** Muda a cada recarga vinda do disco (útil para refazer fetches dependentes, como materiais). */
  versao: number;
  /** Grava o progresso inteiro (otimista: a tela muda na hora). */
  salvar: (p: Progresso) => Promise<void>;
  /** Aplica uma função sobre o progresso mais recente e grava. Evita estado velho em timers e cliques rápidos. */
  mudar: (f: (p: Progresso) => Progresso) => Promise<void>;
};

export function useAssunto(slug: string): ContextoAssunto {
  const [dados, setDados] = useState<AssuntoCarregado | null>(null);
  const [erro, setErro] = useState<string>();
  const [versao, setVersao] = useState(0);
  const atual = useRef<AssuntoCarregado | null>(null);
  const pendentes = useRef(0);

  const definir = (a: AssuntoCarregado | null) => {
    atual.current = a;
    setDados(a);
  };

  const carregar = useCallback(() => {
    buscarJson<AssuntoCarregado>(`/api/assuntos/${encodeURIComponent(slug)}`)
      .then((a) => {
        // Enquanto há gravação em andamento, o progresso local é a verdade.
        if (pendentes.current > 0 && atual.current) a = { ...a, progresso: atual.current.progresso };
        definir(a);
        setErro(undefined);
        setVersao((v) => v + 1);
      })
      .catch((e: Error) => setErro(e.message));
  }, [slug]);

  useEffect(() => {
    definir(null);
    carregar();
  }, [carregar]);
  useEventosConteudo((s) => {
    if (s === slug) carregar();
  });

  const salvar = useCallback(
    async (p: Progresso) => {
      const a = atual.current;
      if (!a) return;
      if (a.progressoBloqueado) {
        mostrarToast("O progresso não foi salvo: progresso.json está com erro. Corrija o arquivo e recarregue.");
        return;
      }
      definir({ ...a, progresso: p });
      pendentes.current++;
      try {
        const r = await fetch(`/api/assuntos/${encodeURIComponent(slug)}/progresso`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(p),
        });
        if (!r.ok) {
          const corpo = (await r.json().catch(() => ({}))) as { erro?: string };
          throw new Error(corpo.erro ?? `erro ${r.status}`);
        }
      } catch (e) {
        mostrarToast(`O progresso não foi salvo: ${(e as Error).message}`);
        pendentes.current--;
        carregar();
        return;
      }
      pendentes.current--;
    },
    [slug, carregar],
  );

  const mudar = useCallback(
    async (f: (p: Progresso) => Progresso) => {
      const a = atual.current;
      if (!a) return;
      await salvar(f(a.progresso));
    },
    [salvar],
  );

  return { dados, erro, versao, salvar, mudar };
}

export async function buscarMaterial(slug: string, id: string): Promise<string> {
  const r = await fetch(`/api/assuntos/${encodeURIComponent(slug)}/materiais/${encodeURIComponent(id)}`);
  if (!r.ok) throw new Error("material não encontrado");
  return r.text();
}
