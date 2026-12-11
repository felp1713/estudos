import { isValidElement, useMemo, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Link } from "react-router";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { remarkGlossario } from "../lib/glossario";
import { TermoDestacado, useGlossarioCompilado } from "./Glossario";

/** Texto puro de um nó React (para gerar âncoras dos títulos). */
export function textoDe(no: ReactNode): string {
  if (typeof no === "string" || typeof no === "number") return String(no);
  if (Array.isArray(no)) return no.map(textoDe).join("");
  if (isValidElement(no)) return textoDe((no.props as { children?: ReactNode }).children);
  return "";
}

export function ancora(texto: string): string {
  return (
    texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "secao"
  );
}

/** Gera âncoras únicas na ordem do documento. */
export function criarGeradorAncoras() {
  const usadas = new Map<string, number>();
  return (texto: string) => {
    const base = ancora(texto);
    const n = usadas.get(base) ?? 0;
    usadas.set(base, n + 1);
    return n === 0 ? base : `${base}-${n + 1}`;
  };
}

/** Títulos ## e ### de um Markdown (ignora blocos de código), com as mesmas âncoras do render. */
export function titulosDe(md: string): { nivel: 2 | 3; texto: string; id: string }[] {
  const gerar = criarGeradorAncoras();
  const saida: { nivel: 2 | 3; texto: string; id: string }[] = [];
  let emCodigo = false;
  for (const linha of md.split("\n")) {
    if (/^\s*(```|~~~)/.test(linha)) {
      emCodigo = !emCodigo;
      continue;
    }
    if (emCodigo) continue;
    const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(linha);
    if (!m) continue;
    const texto = m[2].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "");
    const id = gerar(texto);
    if (m[1].length === 2 || m[1].length === 3) saida.push({ nivel: m[1].length as 2 | 3, texto, id });
  }
  return saida;
}

type Props = {
  texto: string;
  compacto?: boolean;
  className?: string;
  /** Desliga o destaque automático de termos do glossário (ex.: dentro de cartões que viram ou botões). */
  semGlossario?: boolean;
  /** Traduz links relativos (ex.: "02-estudo.md") para rotas do app. Devolve null para manter o link. */
  resolverLink?: (href: string) => string | null;
};

function SpanMarkdown({ children, ...props }: React.HTMLAttributes<HTMLSpanElement> & { "data-glossario-id"?: string }) {
  const termoId = props["data-glossario-id"];
  if (typeof termoId === "string") {
    return <TermoDestacado id={termoId}>{children}</TermoDestacado>;
  }
  return <span {...props}>{children}</span>;
}

export default function Markdown({ texto, compacto = false, className = "", semGlossario = false, resolverLink }: Props) {
  const compilado = useGlossarioCompilado();
  const pluginsRemark = useMemo(
    () => (semGlossario || !compilado ? [remarkGfm] : [remarkGfm, remarkGlossario(compilado)]),
    [semGlossario, compilado],
  );
  const gerar = criarGeradorAncoras();
  // O mesmo título pode renderizar mais de uma vez (StrictMode): guarda o id pela posição no texto
  // para não virar "secao-2" e descasar do índice "Nesta página".
  const porPosicao = new Map<number, string>();
  const titulo =
    (Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6") =>
    ({ children, node }: { children?: ReactNode; node?: { position?: { start: { offset?: number } } } }) => {
      const pos = node?.position?.start.offset;
      let id = pos === undefined ? undefined : porPosicao.get(pos);
      if (id === undefined) {
        id = gerar(textoDe(children));
        if (pos !== undefined) porPosicao.set(pos, id);
      }
      return <Tag id={id}>{children}</Tag>;
    };
  const componentes: Components = {
    h1: titulo("h1"),
    h2: titulo("h2"),
    h3: titulo("h3"),
    h4: titulo("h4"),
    h5: titulo("h5"),
    h6: titulo("h6"),
    table: ({ children }) => (
      <div className="tabela">
        <table>{children}</table>
      </div>
    ),
    a: ({ href, children }) => {
      const externo = !!href && /^https?:\/\//.test(href);
      const rota = href && !externo && !href.startsWith("#") ? (resolverLink?.(href) ?? (href.startsWith("/") ? href : null)) : null;
      if (rota) return <Link to={rota}>{children}</Link>;
      return (
        <a href={href} {...(externo ? { target: "_blank", rel: "noreferrer" } : {})}>
          {children}
        </a>
      );
    },
    span: SpanMarkdown,
  };
  return (
    <div className={`prosa ${compacto ? "prosa-compacta" : ""} ${className}`}>
      <ReactMarkdown
        remarkPlugins={pluginsRemark}
        rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={componentes}
      >
        {texto}
      </ReactMarkdown>
    </div>
  );
}
