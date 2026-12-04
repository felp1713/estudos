/** Anel de progresso (0–100). O arco é verde: progresso concluído é status. */
export default function AnelProgresso({ valor, tamanho = 56, rotulo }: { valor: number; tamanho?: number; rotulo?: string }) {
  const traco = 5;
  const r = (tamanho - traco) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, valor));
  return (
    <div className="relative inline-grid shrink-0 place-items-center" style={{ width: tamanho, height: tamanho }}>
      <svg width={tamanho} height={tamanho} className="-rotate-90" role="img" aria-label={rotulo ?? `${v}% concluído`}>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={r} fill="none" stroke="var(--linha)" strokeWidth={traco} />
        <circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={r}
          fill="none"
          stroke="var(--ok)"
          strokeWidth={traco}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          style={{ transition: "stroke-dashoffset 600ms cubic-bezier(.2,.7,.2,1)", opacity: v === 0 ? 0 : 1 }}
        />
      </svg>
      <span className="absolute text-[0.8rem] font-semibold tabular-nums" aria-hidden>
        {v}%
      </span>
    </div>
  );
}
