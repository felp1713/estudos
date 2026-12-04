import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import { createServer as createViteServer } from "vite";

const PORTA = 3000;

async function iniciar() {
  const app = express();
  const vite = await createViteServer({
    server: { middlewareMode: true },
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

  app.listen(PORTA, "0.0.0.0", () => {
    console.log(`Estudos rodando em http://localhost:${PORTA}`);
  });
}

iniciar();
