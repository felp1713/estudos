import { useEffect } from "react";
import Markdown from "./Markdown";

/**
 * Cartão com frente e verso que vira com clique ou espaço.
 * `atalhoEspaco` liga o atalho global de espaço (desligue quando houver mais de um cartão na tela).
 */
export default function CartaoVirando({
  frente,
  verso,
  virado,
  onVirar,
  atalhoEspaco = true,
}: {
  frente: string;
  verso: string;
  virado: boolean;
  onVirar: () => void;
  atalhoEspaco?: boolean;
}) {
  useEffect(() => {
    if (!atalhoEspaco) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      e.preventDefault();
      onVirar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [atalhoEspaco, onVirar]);

  const face = "face flex min-h-[15rem] flex-col rounded-xl border bg-superficie px-5 py-5 shadow-[0_1px_0_var(--linha)] sm:px-7 sm:py-6";
  return (
    <div className="cena">
      <div
        role="button"
        tabIndex={0}
        aria-pressed={virado}
        aria-label={virado ? "Cartão mostrando o verso. Toque ou clique para ver a frente." : "Cartão mostrando a frente. Toque ou clique para ver o verso."}
        onClick={onVirar}
        onKeyDown={(e) => {
          if (e.key === "Enter") onVirar();
        }}
        className={`cartao-3d cursor-pointer touch-manipulation select-text ${virado ? "virado" : ""}`}
      >
        <div className={`${face} border-linha-forte`} aria-hidden={virado}>
          <p className="text-sm text-tinta-3">Frente</p>
          <div className="flex flex-1 items-center justify-center py-4 text-center">
            <Markdown texto={frente} semGlossario className="text-[1.25rem] leading-snug" />
          </div>
          <p className="text-center text-sm text-tinta-3">
            <span className="so-teclado">
              Clique ou aperte <span className="tecla">espaço</span> para virar
            </span>
            <span className="so-toque">Toque no cartão para virar</span>
          </p>
        </div>
        <div className={`${face} face-verso border-tinta-2`} aria-hidden={!virado}>
          <p className="text-sm text-tinta-3">Verso</p>
          <div className="flex flex-1 items-center py-4">
            <Markdown texto={verso} compacto semGlossario className="w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
