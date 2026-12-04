/**
 * Valida o conteúdo dos assuntos.
 *   npm run validar            → todos (inclusive os que começam com "_")
 *   npm run validar <slug>     → só um
 * Sai com código 1 se houver qualquer erro.
 */
import path from "node:path";
import { carregarAssunto, listarSlugs } from "../server/conteudo";

const RAIZ = path.resolve("conteudo");

async function main() {
  const pedido = process.argv[2];
  const todos = await listarSlugs(RAIZ, true);
  if (pedido && !todos.includes(pedido)) {
    console.error(`✘ assunto "${pedido}" não encontrado em conteudo/ (existem: ${todos.join(", ") || "nenhum"})`);
    process.exit(1);
  }
  const slugs = pedido ? [pedido] : todos;
  if (slugs.length === 0) {
    console.log("Nenhum assunto em conteudo/.");
    return;
  }

  let total = 0;
  for (const slug of slugs) {
    const a = await carregarAssunto(RAIZ, slug);
    total += a.erros.length;
    if (a.erros.length === 0) {
      console.log(`✔ ${slug}: 0 erros`);
      continue;
    }
    console.log(`✘ ${slug}: ${a.erros.length} erro(s)`);
    for (const e of a.erros) {
      console.log(`  ${slug}/${e.arquivo} › ${e.caminho || "(arquivo)"}: ${e.mensagem}`);
    }
  }
  if (total > 0) process.exit(1);
}

main();
