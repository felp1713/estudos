import type { TermoGlossario } from "../../shared/schemas";

export type GlossarioCompilado = {
  porId: Map<string, TermoGlossario>;
  porChave: Map<string, TermoGlossario>;
  regex: RegExp | null;
};

export type SegmentoGlossario =
  | { tipo: "texto"; valor: string }
  | { tipo: "termo"; valor: string; id: string };

function escaparRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizarChave(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Compila os termos do glossário (termo principal + apelidos) em uma única regex Unicode,
 * ordenada do mais longo para o mais curto para que "Dead Letter Queue" vença "Queue"
 * e "Feature Flags" vença "Feature Flag".
 */
export function compilarGlossario(termos?: TermoGlossario[]): GlossarioCompilado | null {
  if (!termos || termos.length === 0) return null;

  const porId = new Map<string, TermoGlossario>();
  const porChave = new Map<string, TermoGlossario>();
  const padroes: string[] = [];

  for (const t of termos) {
    porId.set(t.id, t);
    const variantes = [t.termo, ...(t.apelidos ?? [])];
    for (const v of variantes) {
      const chave = normalizarChave(v);
      if (!chave || porChave.has(chave)) continue;
      porChave.set(chave, t);
      // Espaços aceitam qualquer whitespace (inclusive quebra de linha no Markdown).
      padroes.push(escaparRegex(chave).replace(/ /g, "\\s+"));
    }
  }

  if (padroes.length === 0) return null;

  // Ordena pelo comprimento decrescente para casar expressões compostas antes de termos curtos.
  padroes.sort((a, b) => b.length - a.length);

  // Fronteira Unicode: não casa no meio de letras, números, underscore ou hífen adjacente.
  const regex = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${padroes.join("|")})(?![\\p{L}\\p{N}_-])`, "giu");
  return { porId, porChave, regex };
}

/** Quebra um trecho de texto puro em segmentos normais e termos destacados. */
export function segmentarTexto(texto: string, compilado: GlossarioCompilado | null): SegmentoGlossario[] {
  if (!compilado?.regex || !texto) return [{ tipo: "texto", valor: texto }];

  const saida: SegmentoGlossario[] = [];
  const re = new RegExp(compilado.regex.source, compilado.regex.flags);
  let cursor = 0;

  for (const m of texto.matchAll(re)) {
    const idx = m.index ?? 0;
    const encontrado = m[0];
    const termo = compilado.porChave.get(normalizarChave(encontrado));
    if (!termo) continue;

    if (idx > cursor) {
      saida.push({ tipo: "texto", valor: texto.slice(cursor, idx) });
    }
    saida.push({ tipo: "termo", valor: encontrado, id: termo.id });
    cursor = idx + encontrado.length;
  }

  if (saida.length === 0) return [{ tipo: "texto", valor: texto }];
  if (cursor < texto.length) {
    saida.push({ tipo: "texto", valor: texto.slice(cursor) });
  }
  return saida;
}

type NoMdast = {
  type: string;
  value?: string;
  children?: NoMdast[];
  data?: Record<string, unknown>;
};

const NOS_IGNORADOS = new Set([
  "code",
  "inlineCode",
  "link",
  "linkReference",
  "heading",
  "html",
  "definition",
  "image",
  "imageReference",
  "termoGlossario",
]);

/** Plugin remark que envolve termos conhecidos em `<span data-glossario-id="...">`. */
export function remarkGlossario(compilado: GlossarioCompilado | null) {
  return () => (arvore: NoMdast) => {
    if (!compilado?.regex) return;

    function visitar(no: NoMdast) {
      if (NOS_IGNORADOS.has(no.type) || !no.children) return;

      const novosFilhos: NoMdast[] = [];
      let mudou = false;

      for (const filho of no.children) {
        if (filho.type === "text" && filho.value) {
          const segs = segmentarTexto(filho.value, compilado);
          if (segs.length === 1 && segs[0].tipo === "texto") {
            novosFilhos.push(filho);
          } else {
            mudou = true;
            for (const s of segs) {
              if (s.tipo === "texto") {
                novosFilhos.push({ type: "text", value: s.valor });
              } else {
                novosFilhos.push({
                  type: "termoGlossario",
                  data: {
                    hName: "span",
                    hProperties: { "data-glossario-id": s.id },
                  },
                  children: [{ type: "text", value: s.valor }],
                });
              }
            }
          }
        } else {
          visitar(filho);
          novosFilhos.push(filho);
        }
      }

      if (mudou) no.children = novosFilhos;
    }

    visitar(arvore);
  };
}
