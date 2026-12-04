import chokidar from "chokidar";
import type { Request, Response } from "express";
import path from "node:path";

const SLUG = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;

/** Slug do assunto afetado por uma mudança em `arquivo`, ou null se a mudança deve ser ignorada. */
export function slugDoCaminho(raiz: string, arquivo: string): string | null {
  const rel = path.relative(raiz, path.resolve(arquivo));
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return null;
  const partes = rel.split(path.sep);
  const [slug] = partes;
  if (!SLUG.test(slug)) return null;
  const nome = partes[partes.length - 1];
  if (nome === "progresso.json" || nome.endsWith(".tmp")) return null;
  return slug;
}

/** Observa `raiz` e publica eventos SSE. Devolve o handler de GET /api/eventos. */
export function iniciarEventos(raiz: string) {
  const clientes = new Set<Response>();
  const pendentes = new Map<string, NodeJS.Timeout>();

  const emitir = (slug: string) => {
    clearTimeout(pendentes.get(slug));
    pendentes.set(
      slug,
      setTimeout(() => {
        pendentes.delete(slug);
        const msg = `data: ${JSON.stringify({ slug })}\n\n`;
        for (const c of clientes) c.write(msg);
      }, 150),
    );
  };

  const watcher = chokidar.watch(raiz, {
    ignoreInitial: true,
    usePolling: process.env.CHOKIDAR_USEPOLLING === "true",
    interval: 500,
    binaryInterval: 1000,
    awaitWriteFinish: { stabilityThreshold: 300, pollInterval: 100 },
    ignored: (p: string) => {
      const nome = path.basename(p);
      return nome === "progresso.json" || nome.endsWith(".tmp");
    },
  });
  watcher.on("all", (_evento, arquivo) => {
    const slug = slugDoCaminho(raiz, arquivo);
    if (slug) emitir(slug);
  });
  watcher.on("error", (e) => console.error("[eventos] erro no watcher:", e));

  // Mantém conexões vivas atrás de proxies.
  setInterval(() => {
    for (const c of clientes) c.write(": ping\n\n");
  }, 25000).unref();

  return (req: Request, res: Response) => {
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.flushHeaders();
    res.write("retry: 2000\n\n");
    clientes.add(res);
    req.on("close", () => clientes.delete(res));
  };
}
