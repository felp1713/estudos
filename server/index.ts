import express from "express";
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import { carregarAssunto, lerMaterial, listarAssuntos, listarSlugs, slugValido } from "./conteudo";
import { iniciarEventos } from "./eventos";
import { executarCodigo } from "./executor";
import { ErroAssuntoInexistente, ErroProgressoBloqueado, ErroProgressoInvalido, gravarProgresso } from "./progresso";

const PORTA = 3000;
const RAIZ = path.resolve("conteudo");

async function assuntoExiste(slug: string): Promise<boolean> {
  return slugValido(slug) && (await listarSlugs(RAIZ, true)).includes(slug);
}

export function criarApi(eventos?: express.RequestHandler) {
  const api = express.Router();
  api.use(express.json({ limit: "10mb" }));

  if (eventos) api.get("/eventos", eventos);

  api.get("/assuntos", async (_req, res) => {
    res.json(await listarAssuntos(RAIZ));
  });

  api.get("/assuntos/:slug", async (req, res) => {
    if (!(await assuntoExiste(req.params.slug))) {
      res.status(404).json({ erro: "assunto não encontrado" });
      return;
    }
    res.json(await carregarAssunto(RAIZ, req.params.slug));
  });

  api.get("/assuntos/:slug/materiais/:id", async (req, res) => {
    const md = await lerMaterial(RAIZ, req.params.slug, req.params.id);
    if (md === null) {
      res.status(404).json({ erro: "material não encontrado" });
      return;
    }
    res.type("text/markdown; charset=utf-8").send(md);
  });

  api.put("/assuntos/:slug/progresso", async (req, res) => {
    try {
      await gravarProgresso(RAIZ, req.params.slug, req.body);
      res.status(204).end();
    } catch (e) {
      const msg = (e as Error).message;
      if (e instanceof ErroProgressoBloqueado) res.status(409).json({ erro: msg });
      else if (e instanceof ErroProgressoInvalido) res.status(400).json({ erro: msg });
      else if (e instanceof ErroAssuntoInexistente) res.status(404).json({ erro: msg });
      else {
        console.error(e);
        res.status(500).json({ erro: msg });
      }
    }
  });

  api.post("/assuntos/:slug/desafios/:id/executar", async (req, res) => {
    if (!(await assuntoExiste(req.params.slug))) {
      res.status(404).json({ erro: "assunto não encontrado" });
      return;
    }
    const codigo = req.body?.codigo;
    if (typeof codigo !== "string") {
      res.status(400).json({ erro: 'campo "codigo" obrigatório' });
      return;
    }
    const assunto = await carregarAssunto(RAIZ, req.params.slug);
    const desafio = assunto.desafios?.find((d) => d.id === req.params.id);
    if (!desafio) {
      res.status(404).json({ erro: "desafio não encontrado" });
      return;
    }
    if (!desafio.linguagem || !desafio.testesCodigo) {
      res.status(400).json({ erro: "este desafio não possui testes executáveis configurados" });
      return;
    }
    try {
      const resultado = await executarCodigo({
        linguagem: desafio.linguagem,
        codigo,
        testesCodigo: desafio.testesCodigo,
      });
      res.json(resultado);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: (e as Error).message });
    }
  });

  api.use((_req, res) => {
    res.status(404).json({ erro: "rota não encontrada" });
  });

  return api;
}

async function iniciar() {
  const app = express();
  const servidor = http.createServer(app);
  app.use("/api", criarApi(iniciarEventos(RAIZ)));

  const vite = await createViteServer({
    // HMR pelo mesmo servidor HTTP (porta 3000), já que só ela é exposta pelo container.
    // allowedHosts: aceita o nome MagicDNS do Tailscale (<pc>.<tailnet>.ts.net) para abrir no celular.
    // IPs (inclusive os 100.x do Tailscale) e localhost já são aceitos pelo Vite.
    server: { middlewareMode: true, hmr: { server: servidor }, allowedHosts: [".ts.net"] },
    appType: "custom",
  });
  app.use(vite.middlewares);

  app.use(async (req, res, next) => {
    try {
      const bruto = await fs.readFile(path.resolve("index.html"), "utf-8");
      const html = await vite.transformIndexHtml(req.originalUrl, bruto);
      res.status(200).set({ "Content-Type": "text/html" }).end(html);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });

  servidor.listen(PORTA, "0.0.0.0", () => {
    console.log(`Estudos rodando em http://localhost:${PORTA}`);
  });
}

iniciar();
