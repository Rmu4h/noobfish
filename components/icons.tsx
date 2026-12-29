import type { MoveType } from "@/lib/analysis/rules";

const LINES = {
  review: "M12 5v14M5 12h14",
  find: "M10.5 4.5a6 6 0 1 0 0 12a6 6 0 1 0 0-12M15 15l5 5",
  cup: "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3",
  back: "M15 5l-7 7 7 7",
  down: "M5 9l7 7 7-7",
};

export function Icon({ name, size = 22 }: { name: keyof typeof LINES; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="flex-none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={LINES[name]} />
    </svg>
  );
}

const S = "var(--color-surface)";
const stroke = { stroke: S, strokeWidth: 2.6, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** NoobFish's own marks. Chess.com's classification glyphs must not be used. */
export function MoveTypeIcon({ type, size = 24, color }: { type: MoveType; size?: number; color?: string }) {
  const c = color ?? (type === "blunder" ? "var(--color-danger)" : `var(--color-${type})`);
  const shapes: Record<MoveType, React.ReactNode> = {
    brilliant: (
      <>
        <path d="M6.5 3h11L23 9.5 12 22 1 9.5Z" fill={c} />
        <path d="M7 9.5h10" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
      </>
    ),
    best: (
      <>
        <circle cx="12" cy="12" r="11" fill={c} />
        <path d="M7 12.5l3.5 3.5L17 9" {...stroke} />
      </>
    ),
    good: (
      <>
        <rect x="2" y="2" width="20" height="20" rx="6" fill={c} />
        <path d="M12 7.5v9M7.5 12h9" {...stroke} />
      </>
    ),
    mistake: (
      <>
        <path d="M12 1.5L23 21.5H1Z" fill={c} stroke={c} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 9v5.5M12 18v.1" {...stroke} />
      </>
    ),
    missed: (
      <>
        <circle cx="12" cy="12" r="9.5" fill="none" stroke={c} strokeWidth="3" strokeDasharray="11 4" />
        <circle cx="12" cy="12" r="3.5" fill={c} />
      </>
    ),
    blunder: (
      <>
        <circle cx="12" cy="12" r="11" fill={c} />
        <path d="M12 6v10M7.5 12l4.5 4.5 4.5-4.5" {...stroke} stroke="#fff" />
      </>
    ),
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="block flex-none">
      {shapes[type]}
    </svg>
  );
}
