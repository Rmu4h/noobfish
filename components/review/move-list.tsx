import { Fragment, useEffect, useRef } from "react";
import type { MoveResult } from "@/lib/analysis/analyze";
import { markOf, type Mark } from "@/lib/analysis/rules";
import { showTime } from "@/lib/chess/clock";
import { moveNumber, type LineStep, type Ply } from "@/lib/chess/game";
import { cn } from "@/lib/utils";
import { MoveTypeIcon, TYPE_TEXT } from "../icons";
import { MoveText } from "../move-text";
import { isMarked } from "./move-details";
import { TYPE_NAME } from "./win-graph";

/** A move's number, read from the position after it. */
const numberOf = (s: LineStep) => `${moveNumber(s.fen) - (s.color === "b" ? 1 : 0)}${s.color === "b" ? "..." : "."}`;

export type ListLine = {
  /** The game move it is listed under. */
  at: number;
  steps: LineStep[];
  /** Marks of the moves that were rated. */
  marks?: (Mark | undefined)[];
  /** The step on the board, or null when the board shows the game. */
  step: number | null;
  label: string;
  onStep: (step: number) => void;
};

function Line({ steps, marks, step, label, onStep }: ListLine) {
  return (
    <div role="group" aria-label={label} className="mt-0.5 mb-1.5 ml-3 flex flex-wrap items-center gap-x-[3px] gap-y-0.5 border-l-2 border-field py-0.5 pl-3">
      {steps.map((s, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onStep(i)}
          aria-label={`${numberOf(s)} ${s.san}${marks?.[i] ? `, ${TYPE_NAME[marks[i]]}` : ""}`}
          aria-current={i === step || undefined}
          className={cn("flex min-h-11 items-center gap-[3px] rounded-md px-1.5 font-semibold wide:min-h-8", i === step ? "bg-ink text-white [--piece-lines:var(--color-ink)]" : "text-muted hover:bg-soft")}
        >
          {(s.color === "w" || i === 0) && <span className="font-medium">{numberOf(s)}</span>}
          {marks?.[i] && <span className={cn("rounded-full", i === step && "bg-white p-px")}><MoveTypeIcon type={marks[i]} size={16} /></span>}
          <MoveText san={s.san} color={s.color} size={22} />
        </button>
      ))}
    </div>
  );
}

export function MoveList({ plies, moves, book, times, current, lines, onPick }: {
  plies: Ply[];
  /** Results so far; moves without one cannot be opened yet. */
  moves: MoveResult[];
  /** The last book move of each player. */
  book: number[];
  /** Seconds spent on each move, when the game has them. */
  times: number[] | null;
  current: number;
  /** Moves that were not played, shown under the game moves they belong to. */
  lines: ListLine[];
  onPick: (ply: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const open = lines.find((l) => l.step !== null);
  // Follow the current move inside the list without scrolling the page.
  useEffect(() => {
    const box = list.current;
    const item = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && item) box.scrollTop = item.offsetTop - box.clientHeight / 2 + item.clientHeight / 2;
  }, [current, open?.label, open?.step, open?.steps.length]);

  const rows: { no: number; w?: number; b?: number }[] = [];
  plies.forEach((p, i) => {
    if (p.color === "w" || !rows.length) rows.push({ no: moveNumber(p.fen) });
    rows[rows.length - 1][p.color] = i;
  });

  // A full bar is four times the average, so one long think does not flatten the rest.
  const full = times ? Math.max(1, (4 * times.reduce((a, b) => a + b, 0)) / times.length) : 1;
  const time = (i: number | undefined) =>
    times && i !== undefined && (
      <span className="flex items-center gap-1">
        <span className="flex w-4 flex-none justify-end">
          <span
            className={cn("h-2 min-w-[3px] rounded-[1px]", plies[i].color === "w" ? "bg-[#a9b2c2]" : "bg-ink")}
            style={{ width: `${Math.min(1, times[i] / full) * 100}%` }}
          />
        </span>
        {showTime(times[i])}
      </span>
    );

  const cell = (i: number | undefined) => {
    if (i === undefined) return <span />;
    const { san, color } = plies[i];
    const type = moves[i] && markOf(moves[i].type, book.includes(i));
    const marked = type && isMarked(type);
    return (
      <button
        type="button"
        disabled={!type}
        onClick={() => onPick(i)}
        aria-current={(i === current && !open) || undefined}
        aria-label={`Move ${moveNumber(plies[i].fen)}, ${san}${marked ? `, ${TYPE_NAME[type]}` : ""}${times ? `, ${showTime(times[i])}` : ""}`}
        className={cn(
          "flex min-h-11 items-center gap-[5px] rounded-[7px] pr-0.5 pl-1 text-left font-semibold whitespace-nowrap enabled:hover:bg-soft disabled:opacity-50 wide:min-h-[33px]",
          marked && (type === "brilliant" ? "text-brilliant-text" : TYPE_TEXT[type]),
          i === current && "bg-soft",
          i === current && !open && "ring-2 ring-current ring-inset",
        )}
      >
        {marked ? <MoveTypeIcon type={type} size={18} /> : <span className="w-4.5 flex-none" />}
        <MoveText san={san} color={color} />
      </button>
    );
  };

  return (
    <div className="relative h-59 flex-none border-t border-line wide:h-auto wide:min-h-50 wide:flex-[1_1_200px]">
      <div ref={list} role="group" aria-label="All moves" className="absolute inset-x-0 top-1.5 bottom-0 overflow-y-auto">
        {rows.map((r) => (
          <Fragment key={r.no}>
            <div className={cn("grid items-center", times ? "grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_3.75rem]" : "grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1fr)]")}>
              <span className="pl-1 text-sm text-muted">{r.no}.</span>
              {cell(r.w)}
              {cell(r.b)}
              {/* The same times are read out with the moves. */}
              {times && <div aria-hidden className="px-1 text-xs leading-[15px] text-muted tabular-nums">{time(r.w)}{time(r.b)}</div>}
            </div>
            {lines.map((l) => (r.w === l.at || r.b === l.at) && <Line key={l.label} {...l} />)}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
