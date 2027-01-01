import type { Mark } from "@/lib/analysis/rules";

const LINES = {
  review: "M12 5v14M5 12h14",
  find: "M10.5 4.5a6 6 0 1 0 0 12a6 6 0 1 0 0-12M15 15l5 5",
  cup: "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3v3M12 3v3",
  back: "M15 5l-7 7 7 7",
  forward: "M5 12h14M13 6l6 6-6 6",
  overview: "M4 4h7v9H4ZM13 4h7v5h-7ZM13 11h7v9h-7ZM4 15h7v5H4Z",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  muted: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5",
  moves: "M9 6h11M9 12h11M9 18h11M4.5 6v.1M4.5 12v.1M4.5 18v.1",
};

export function Icon({ name, size = 22 }: { name: keyof typeof LINES; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="flex-none" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={LINES[name]} />
    </svg>
  );
}

const S = "#fff";
const stroke = { stroke: S, strokeWidth: 2.6, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Text color of each move type. Icons take the color of their text. */
export const TYPE_TEXT: Record<Mark, string> = {
  brilliant: "text-brilliant", best: "text-best", good: "text-good", book: "text-book", mistake: "text-mistake", missed: "text-missed", blunder: "text-blunder",
};

const MARKS: Record<Mark, React.ReactNode> = {
  brilliant: (
    <>
      <path d="M6.5 3h11L23 9.5 12 22 1 9.5Z" fill="currentColor" />
      <path d="M7 9.5h10" stroke={S} strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  best: (
    <>
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M7 12.5l3.5 3.5L17 9" {...stroke} />
    </>
  ),
  good: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="currentColor" />
      <path d="M12 7.5v9M7.5 12h9" {...stroke} />
    </>
  ),
  book: (
    <>
      <path d="M4 3.5A2.5 2.5 0 0 1 6.5 1h11A2.5 2.5 0 0 1 20 3.5V23l-8-5.5L4 23Z" fill="currentColor" />
      <path d="M8.5 6.5h7M8.5 11h7" {...stroke} />
    </>
  ),
  mistake: (
    <>
      <path d="M12 1.5L23 21.5H1Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 9v5.5M12 18v.1" {...stroke} />
    </>
  ),
  missed: (
    <>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="11 4" />
      <circle cx="12" cy="12" r="3.5" fill="currentColor" />
    </>
  ),
  blunder: (
    <>
      <circle cx="12" cy="12" r="11" fill="currentColor" />
      <path d="M12 6v10M7.5 12l4.5 4.5 4.5-4.5" {...stroke} />
    </>
  ),
};

/** NoobFish's own marks. Chess.com's classification glyphs must not be used. */
export function MoveTypeIcon({ type, size = 24 }: { type: Mark; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={`block flex-none ${TYPE_TEXT[type]}`}>
      {MARKS[type]}
    </svg>
  );
}
