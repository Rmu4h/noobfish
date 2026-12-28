import type { Color } from "chess.js";

export type BoardArrow = { uci: string; kind: "played" | "best" | "alt" };

const ARROW = { played: "#D62839", best: "#12804A", alt: "#2463EB" };
const FILES = "abcdefgh";

function pieces(fen: string) {
  const found: { name: string; square: string }[] = [];
  fen
    .split(" ")[0]
    .split("/")
    .forEach((row, r) => {
      let f = 0;
      for (const c of row) {
        if (/\d/.test(c)) f += Number(c);
        else found.push({ name: (c < "a" ? "w" : "b") + c.toUpperCase(), square: FILES[f++] + (8 - r) });
      }
    });
  return found;
}

function arrowShape([a, b]: [number, number], [c, d]: [number, number]) {
  const length = Math.hypot(c - a, d - b);
  const u = (c - a) / length;
  const v = (d - b) / length;
  const x2 = c + 50 - u * 6;
  const y2 = d + 50 - v * 6;
  const bx = x2 - u * 36;
  const by = y2 - v * 36;
  return {
    line: `M${a + 50 + u * 30} ${b + 50 + v * 30}L${bx} ${by}`,
    head: `M${x2} ${y2}L${bx - v * 21} ${by + u * 21}L${bx + v * 21} ${by - u * 21}Z`,
  };
}

export function Board({ fen, side = "w", arrows = [], marks = [], label }: {
  fen: string;
  side?: Color;
  arrows?: BoardArrow[];
  /** Squares to highlight, usually the last move. */
  marks?: string[];
  label: string;
}) {
  const xy = (square: string): [number, number] => {
    const f = FILES.indexOf(square[0]);
    const r = 8 - Number(square[1]);
    return side === "w" ? [f * 100, r * 100] : [(7 - f) * 100, (7 - r) * 100];
  };
  const files = side === "w" ? [...FILES] : [...FILES].reverse();
  const ranks = side === "w" ? [..."87654321"] : [..."12345678"];
  return (
    <div className="relative aspect-square overflow-hidden bg-[#b98b57]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/board-wood.jpg" alt="" className="absolute inset-0 size-full" />
      <svg viewBox="0 0 800 800" role="img" aria-label={label} className="relative block size-full">
        {marks.map((s) => {
          const [x, y] = xy(s);
          return <rect key={s} x={x} y={y} width="100" height="100" fill="#FFC42E" opacity=".55" />;
        })}
        <g fontFamily="'Segoe UI', Arial, sans-serif" fontSize="23" fontWeight="600" aria-hidden>
          {ranks.map((n, i) => (
            <text key={n} x="6" y={i * 100 + 24} fill={i % 2 ? "#EBCFA6" : "#64401F"}>{n}</text>
          ))}
          {files.map((n, i) => (
            <text key={n} x={i * 100 + 94} y="793" textAnchor="end" fill={i % 2 ? "#64401F" : "#EBCFA6"}>{n}</text>
          ))}
        </g>
        {pieces(fen).map((p) => {
          const [x, y] = xy(p.square);
          return <image key={p.square} href={`/pieces/${p.name}.svg`} x={x} y={y} width="100" height="100" />;
        })}
        {arrows.map((a) => {
          const { line, head } = arrowShape(xy(a.uci.slice(0, 2)), xy(a.uci.slice(2, 4)));
          const color = ARROW[a.kind];
          return (
            <g key={a.kind} fill="none">
              <path d={line} stroke="#fff" strokeWidth="25" />
              <path d={head} fill={color} stroke="#fff" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" />
              <path d={line} stroke={color} strokeWidth="17" strokeDasharray={a.kind === "played" ? "26 12" : undefined} />
              <path d={head} fill={color} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Win chance of the player at the bottom. */
export function BoardWithBar({ win, ...board }: React.ComponentProps<typeof Board> & { win: number }) {
  const bottom = board.side === "b" ? "#14213D" : "#FFFFFF";
  const top = board.side === "b" ? "#FFFFFF" : "#14213D";
  return (
    <div className="flex gap-2">
      <div
        role="img"
        aria-label={`Winning chances: ${Math.round(win)}%`}
        className="flex w-3.5 flex-none flex-col justify-end overflow-hidden rounded-[5px] wide:w-6.5"
        style={{ background: top }}
      >
        <div className="transition-[height] duration-250" style={{ height: `${win}%`, background: bottom }} />
      </div>
      <div className="min-w-0 flex-1">
        <Board {...board} />
      </div>
    </div>
  );
}
