"use client";

import type { Color } from "chess.js";
import { useEffect, useState } from "react";
import { playback, track } from "@/lib/chess/motion";
import { cn } from "@/lib/utils";

export type BoardArrow = { uci: string; color: string; dashed?: boolean };

export const ARROW = { best: "#12804A", alt: "#2463EB" };
const FILES = "abcdefgh";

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

/** How long one move takes. The slide itself is in globals.css. */
const MOVE_MS = 260;

/** Plays the moves between two positions one after another. */
function usePlayback(fen: string, order: string[]) {
  const [state, setState] = useState({ target: fen, queue: [fen] });
  let { queue } = state;
  if (state.target !== fen) {
    queue = playback(order, queue[0], fen);
    setState({ target: fen, queue });
  }
  const more = queue.length > 1;
  useEffect(() => {
    if (!more) return;
    const timer = setTimeout(() => setState((s) => ({ ...s, queue: s.queue.slice(1) })), MOVE_MS);
    return () => clearTimeout(timer);
  }, [more, queue]);
  return { shown: queue[0], settled: !more };
}

type BoardProps = {
  fen: string;
  side?: Color;
  arrows?: BoardArrow[];
  /** Squares to highlight, usually the last move. */
  marks?: string[];
  markColor?: string;
  label: string;
  /** Positions in the order they are played, to animate the moves between them. */
  order?: string[];
};

/** Turning the board around is not a move, so each side gets its own board. */
export const Board = (props: BoardProps) => <SideBoard key={props.side ?? "w"} {...props} />;

function SideBoard({ fen, side = "w", arrows = [], marks = [], markColor = "#FFC42E", label, order = [] }: BoardProps) {
  const { shown, settled } = usePlayback(fen, order);
  const [tracked, setTracked] = useState(() => track(null, shown));
  let now = tracked;
  if (tracked.fen !== shown) setTracked((now = track(tracked, shown)));

  const xy = (square: string): [number, number] => {
    const f = FILES.indexOf(square[0]);
    const r = 8 - Number(square[1]);
    return side === "w" ? [f * 100, r * 100] : [(7 - f) * 100, (7 - r) * 100];
  };
  const files = side === "w" ? [...FILES] : [...FILES].reverse();
  const ranks = side === "w" ? [..."87654321"] : [..."12345678"];
  const place = (square: string) => {
    const [x, y] = xy(square);
    return { transform: `translate(${x}%, ${y}%)` };
  };
  return (
    <div role="img" aria-label={label} className="relative isolate aspect-square overflow-hidden bg-[#b98b57]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/board-wood.jpg" alt="" className="absolute inset-0 size-full" />
      <svg viewBox="0 0 800 800" aria-hidden className="absolute inset-0 size-full">
        {marks.map((s) => {
          const [x, y] = xy(s);
          return <rect key={s} x={x} y={y} width="100" height="100" fill={markColor} opacity=".55" />;
        })}
        <g fontFamily="'Segoe UI', Arial, sans-serif" fontSize="23" fontWeight="600">
          {ranks.map((n, i) => (
            <text key={n} x="6" y={i * 100 + 24} fill={i % 2 ? "#EBCFA6" : "#64401F"}>{n}</text>
          ))}
          {files.map((n, i) => (
            <text key={n} x={i * 100 + 94} y="793" textAnchor="end" fill={i % 2 ? "#64401F" : "#EBCFA6"}>{n}</text>
          ))}
        </g>
      </svg>
      {now.taken.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${p.id} ${now.fen}`} src={`/pieces/${p.name}.svg`} alt="" draggable={false} className="piece piece-taken" style={place(p.square)} />
      ))}
      {now.pieces.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p.id} src={`/pieces/${p.name}.svg`} alt="" draggable={false} data-square={p.square} className={cn("piece", p.moved && "z-2")} style={place(p.square)} />
      ))}
      {settled && arrows.length > 0 && (
        <svg key={fen} viewBox="0 0 800 800" aria-hidden className="arrows absolute inset-0 z-3 size-full">
          {arrows.map((a) => {
            const { line, head } = arrowShape(xy(a.uci.slice(0, 2)), xy(a.uci.slice(2, 4)));
            return (
              <g key={a.uci} fill="none">
                <path d={line} stroke="#fff" strokeWidth="25" />
                <path d={head} fill={a.color} stroke="#fff" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" />
                <path d={line} stroke={a.color} strokeWidth="17" strokeDasharray={a.dashed ? "26 12" : undefined} />
                <path d={head} fill={a.color} />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

/** Win chance of the player at the bottom. */
export function BoardWithBar({ win, ...board }: React.ComponentProps<typeof Board> & { win: number }) {
  const bottom = board.side === "b" ? "#14213D" : "#FFFFFF";
  const top = board.side === "b" ? "#FFFFFF" : "#14213D";
  return (
    <div className="flex gap-2 max-wide:sticky max-wide:top-0 max-wide:z-20 max-wide:mx-auto max-wide:w-[min(100%,max(50svh,280px))] max-wide:bg-page max-wide:py-1 max-wide:transition-[background-color] max-wide:duration-350 max-wide:ease-[ease]">
      <div
        role="img"
        aria-label={`Winning chances: ${Math.round(win)}%`}
        className="flex w-3 flex-none flex-col justify-end overflow-hidden rounded-[5px] border border-edge wide:w-6"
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
