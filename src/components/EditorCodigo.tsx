import { useEffect, useRef } from "react";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { EditorView, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, StreamLanguage, bracketMatching, indentOnInput, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { javascript } from "@codemirror/lang-javascript";
import { ruby } from "@codemirror/legacy-modes/mode/ruby";
import { tags } from "@lezer/highlight";
import type { LinguagemDesafio } from "../../shared/schemas";

const estiloSintaxe = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.moduleKeyword, tags.bool, tags.null, tags.self], color: "var(--hl-chave)" },
  { tag: [tags.string, tags.regexp, tags.special(tags.string), tags.atom], color: "var(--hl-texto)" },
  { tag: [tags.number, tags.integer, tags.float, tags.propertyName], color: "var(--hl-numero)" },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.className, tags.typeName, tags.definition(tags.variableName)], color: "var(--hl-titulo)", fontWeight: "600" },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: "var(--tinta-3)", fontStyle: "italic" },
]);

function temaApp(alturaMin: string): Extension {
  return EditorView.theme({
    "&": {
      backgroundColor: "var(--codigo-fundo)",
      color: "var(--tinta)",
      fontFamily: "var(--font-mono)",
      fontSize: "0.875rem",
    },
    "&.cm-focused": {
      outline: "none",
    },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      lineHeight: "1.6",
      minHeight: alturaMin,
      overflow: "auto",
    },
    ".cm-content": {
      padding: "0.75rem 0",
      caretColor: "var(--tinta)",
    },
    ".cm-line": {
      padding: "0 0.9rem",
    },
    ".cm-gutters": {
      backgroundColor: "var(--codigo-fundo)",
      color: "var(--tinta-3)",
      borderRight: "1px solid var(--linha)",
      userSelect: "none",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "color-mix(in oklab, var(--tinta) 6%, transparent)",
      color: "var(--tinta-2)",
    },
    ".cm-activeLine": {
      backgroundColor: "color-mix(in oklab, var(--tinta) 4%, transparent)",
    },
    ".cm-selectionBackground, ::selection": {
      backgroundColor: "color-mix(in oklab, var(--hl-titulo) 26%, transparent) !important",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "var(--tinta)",
      borderLeftWidth: "2px",
    },
    ".cm-matchingBracket": {
      backgroundColor: "color-mix(in oklab, var(--hl-titulo) 22%, transparent)",
      outline: "1px solid var(--linha-forte)",
    },
  });
}

function extensaoLinguagem(linguagem: LinguagemDesafio): Extension {
  if (linguagem === "ruby") return StreamLanguage.define(ruby);
  if (linguagem === "typescript") return javascript({ typescript: true });
  return javascript();
}

type Props = {
  valor: string;
  linguagem: LinguagemDesafio;
  somenteLeitura?: boolean;
  alturaMin?: string;
  ariaLabel: string;
  onMudar?: (novo: string) => void;
  onExecutar?: () => void;
};

export default function EditorCodigo({
  valor,
  linguagem,
  somenteLeitura = false,
  alturaMin = "18rem",
  ariaLabel,
  onMudar,
  onExecutar,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onMudarRef = useRef(onMudar);
  onMudarRef.current = onMudar;
  const onExecutarRef = useRef(onExecutar);
  onExecutarRef.current = onExecutar;

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) return;

    const extensoes: Extension[] = [
      lineNumbers(),
      bracketMatching(),
      indentUnit.of("  "),
      syntaxHighlighting(estiloSintaxe),
      extensaoLinguagem(linguagem),
      temaApp(alturaMin),
      EditorView.contentAttributes.of({ "aria-label": ariaLabel }),
      Prec.highest(
        keymap.of([
          {
            key: "Mod-Enter",
            run: () => {
              onExecutarRef.current?.();
              return true;
            },
          },
        ]),
      ),
    ];

    if (somenteLeitura) {
      extensoes.push(EditorState.readOnly.of(true), EditorView.editable.of(false));
    } else {
      extensoes.push(
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        indentOnInput(),
        closeBrackets(),
        keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) {
            onMudarRef.current?.(u.state.doc.toString());
          }
        }),
      );
    }

    const view = new EditorView({
      state: EditorState.create({ doc: valor, extensions: extensoes }),
      parent,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Recria apenas se mudar a linguagem, modo leitura ou altura base.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linguagem, somenteLeitura, alturaMin, ariaLabel]);

  // Sincroniza alterações externas (ex.: botão "Restaurar inicial" ou outra aba) sem perder o cursor ao digitar.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const atual = view.state.doc.toString();
    if (atual === valor) return;
    view.dispatch({
      changes: { from: 0, to: atual.length, insert: valor },
    });
  }, [valor]);

  return <div ref={containerRef} className="overflow-hidden" />;
}
