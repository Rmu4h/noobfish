"use client";

import type { Color } from "chess.js";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Mark } from "@/lib/analysis/rules";
import { playback, soundOf, track, type Tracked } from "@/lib/chess/motion";
import { playMove } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { MoveTypeIcon } from "./icons";

/** Color of the arrows a visitor draws, chosen by the site owner. */
const DRAWN = "rgba(255, 170, 0, 0.65)";

/** One flat shape, so a see-through arrow has the same color all over. */
function drawnShape([a, b]: [number, number], [c, d]: [number, number]) {
  const length = Math.hypot(c - a, d - b);
  const [u, v] = [(c - a) / length, (d - b) / length];
  const at = (along: number, across: number) => `${(a + 50 + u * along - v * across).toFixed(1)} ${(b + 50 + v * along + u * across).toFixed(1)}`;
  const neck = length - 36;
  return `M${at(36, 11)}L${at(neck, 11)}L${at(neck, 26)}L${at(length, 0)}L${at(neck, -26)}L${at(neck, -11)}L${at(36, -11)}Z`;
}

/** Arrows drawn with the right mouse button. They belong to one position and go away with it. */
function useDrawing(fen: string, side: Color) {
  const [drawn, setDrawn] = useState<{ fen: string; arrows: string[] }>({ fen, arrows: [] });
  const [drag, setDrag] = useState<{ from: string; to: string } | null>(null);
  const arrows = drawn.fen === fen ? drawn.arrows : [];
  const squareAt = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const f = Math.floor(((e.clientX - box.left) / box.width) * 8);
    const r = Math.floor(((e.clientY - box.top) / box.height) * 8);
    if (f < 0 || f > 7 || r < 0 || r > 7) return null;
    return side === "w" ? FILES[f] + (8 - r) : FILES[7 - f] + (r + 1);
  };
  return {
    arrows: drag && drag.from !== drag.to ? [...arrows.filter((a) => a !== drag.from + drag.to), drag.from + drag.to] : arrows,
    handlers: {
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        if (e.pointerType !== "mouse") return;
        // On a Mac, Control and a click are the right button.
        if (e.button !== 2 && !(e.button === 0 && e.ctrlKey)) return setDrawn({ fen, arrows: [] });
        const from = squareAt(e);
        if (!from) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ from, to: from });
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const to = drag && squareAt(e);
        if (to && to !== drag.to) setDrag({ ...drag, to });
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (!drag) return;
        setDrag(null);
        const to = squareAt(e);
        if (!to || to === drag.from) return;
        const arrow = drag.from + to;
        // Drawing the same arrow again removes it.
        setDrawn({ fen, arrows: arrows.includes(arrow) ? arrows.filter((a) => a !== arrow) : [...arrows, arrow] });
      },
      onPointerCancel: () => setDrag(null),
    },
  };
}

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

/** Gives every shown move its sound. */
function useMoveSound(now: Tracked, order: string[], on: boolean) {
  const last = useRef(now.fen);
  useEffect(() => {
    const from = last.current;
    last.current = now.fen;
    if (on && from !== now.fen) playMove(soundOf(order, from, now));
  }, [now, order, on]);
}

type BoardProps = {
  fen: string;
  side?: Color;
  arrows?: BoardArrow[];
  /** Squares to highlight, usually the last move. */
  marks?: string[];
  markColor?: string;
  /** Mark of the last move, shown on the corner of the square it went to. */
  badge?: Mark | null;
  label: string;
  /** Positions in the order they are played, to animate the moves between them. */
  order?: string[];
  /** Plays a sound with every move. */
  sound?: boolean;
};

/** Turning the board around is not a move, so each side gets its own board. */
export const Board = (props: BoardProps) => <SideBoard key={props.side ?? "w"} {...props} />;

function SideBoard({ fen, side = "w", arrows = [], marks = [], markColor = "#FFC42E", badge, label, order = [], sound = false }: BoardProps) {
  const { shown, settled } = usePlayback(fen, order);
  const [tracked, setTracked] = useState(() => track(null, shown));
  const drawing = useDrawing(fen, side);
  let now = tracked;
  if (tracked.fen !== shown) setTracked((now = track(tracked, shown)));
  useMoveSound(now, order, sound);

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
  // On the corner of the square, but never past the edge of the board.
  const corner = (square: string) => {
    const [x, y] = xy(square);
    return { left: `${Math.min(x + 94, 777) / 8}%`, top: `${Math.max(y + 6, 23) / 8}%` };
  };
  return (
    <div role="img" aria-label={label} {...drawing.handlers} className="relative isolate aspect-square overflow-hidden bg-[#b98b57]">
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
      {settled && badge && marks[1] && (
        <div key={`badge ${fen}`} className="badge absolute z-3 flex size-[4.6%] max-wide:size-[5.6%] -translate-1/2 items-center justify-center rounded-full bg-white p-[0.45%] shadow-[0_1px_3px_rgb(20_33_61/0.45)] [&>svg]:size-full" style={corner(marks[1])}>
          <MoveTypeIcon type={badge} />
        </div>
      )}
      {drawing.arrows.length > 0 && (
        <svg viewBox="0 0 800 800" aria-hidden className="drawn absolute inset-0 z-4 size-full">
          {drawing.arrows.map((a) => (
            <path key={a} d={drawnShape(xy(a.slice(0, 2)), xy(a.slice(2, 4)))} fill={DRAWN} />
          ))}
        </svg>
      )}
    </div>
  );
}

/** The board with the win chance of the player at the bottom. `stays` keeps it in view on phones. */
export function BoardWithBar({ win, stays, ...board }: React.ComponentProps<typeof Board> & { win: number; stays?: boolean }) {
  const bottom = board.side === "b" ? "#14213D" : "#FFFFFF";
  const top = board.side === "b" ? "#FFFFFF" : "#14213D";
  return (
    // On phones the bar lies on top of the board, which then takes the full width.
    <div className={cn(stays && "max-wide:sticky max-wide:top-0 max-wide:z-20", "max-wide:mx-[calc(var(--gutter)*-1)] max-wide:bg-page max-wide:pb-1 max-wide:transition-[background-color] max-wide:duration-350 max-wide:ease-[ease]")}>
      <div className="mx-auto flex gap-2 max-wide:w-[min(100%,max(60svh,280px))] max-wide:flex-col max-wide:gap-0">
        <div
          role="img"
          aria-label={`Winning chances: ${Math.round(win)}%`}
          className="flex h-2 flex-none overflow-hidden border-edge wide:h-auto wide:w-6 wide:flex-col wide:justify-end wide:rounded-[5px] wide:border"
          style={{ background: top, "--win": `${win}%` } as React.CSSProperties}
        >
          <div className="h-full w-(--win) transition-[height,width] duration-250 wide:h-(--win) wide:w-full" style={{ background: bottom }} />
        </div>
        <div className="min-w-0 flex-1">
          <Board {...board} />
        </div>
      </div>
    </div>
  );
}
