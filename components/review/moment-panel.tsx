import { Fragment, useEffect, useRef } from "react";
import type { KeyMoment, MoveResult } from "@/lib/analysis/analyze";
import type { MoveType } from "@/lib/analysis/rules";
import { notate, type Ply } from "@/lib/chess/game";
import { cn } from "@/lib/utils";
import { FishSays } from "../fish";
import { Icon, MoveTypeIcon } from "../icons";
import { Button } from "../ui/button";
import { TYPE_NAME } from "./win-graph";

const MOOD = { mistake: "think", blunder: "oops", missed: "missed", brilliant: "wow" } as const;

/** Solid colors for moves that must stand out. */
const FILL: Partial<Record<MoveType, string>> = {
  brilliant: "bg-[#6C35D1] text-white",
  mistake: "bg-mistake text-navy",
  missed: "bg-missed text-navy",
  blunder: "bg-danger text-white",
};

/** Blunder and mistake keep their own mark; the others take the text color to stay visible on the fill. */
const FillIcon = ({ type }: { type: MoveType }) => (
  <MoveTypeIcon type={type} size={20} color={type === "missed" || type === "brilliant" ? "currentColor" : undefined} />
);

export function TypeBadge({ type, className }: { type: MoveType; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5 rounded-md px-2 py-0.5 font-sans text-[15px] font-semibold whitespace-nowrap", FILL[type] ?? "bg-raise text-ink", className)}>
      <FillIcon type={type} />
      {TYPE_NAME[type]}
    </span>
  );
}

function TypeLine({ type, no }: { type: MoveType; no: number }) {
  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-x-2 text-[15px] font-semibold">
      <TypeBadge type={type} />
      move {no}
    </div>
  );
}
const TONE = { best: "var(--color-best)", played: "var(--color-blunder)", alt: "var(--color-good)" };

function MoveRow({ tone, dashed, label, san, win }: { tone: keyof typeof TONE; dashed?: boolean; label: string; san: string; win: number }) {
  return (
    <div className="flex min-h-8.5 items-center gap-3">
      <svg viewBox="0 0 34 14" width="34" height="14" aria-hidden className="flex-none">
        <path d="M1 7H22" stroke={TONE[tone]} strokeWidth="5" strokeDasharray={dashed ? "7 3" : undefined} />
        <path d="M33 7L20 0V14Z" fill={TONE[tone]} />
      </svg>
      <span className="flex-1 text-muted">{label}</span>
      <strong className="text-lg font-semibold">{san}</strong>
      <span className="w-12 text-right tabular-nums">{Math.round(win)}%</span>
    </div>
  );
}

/** A move of yours that deserves an explanation. */
export function MomentBody({ moment: m, step, onShow }: { moment: KeyMoment; step: number; onShow: () => void }) {
  const next = m.line[step];
  const label = !next ? "Back to your move" : `${step ? "Continue" : "Show me"}: ${notate(next)}`;
  return (
    <>
      <FishSays mood={MOOD[m.type]}>
        <TypeLine type={m.type} no={m.no} />
        <h2 className="mb-1 text-[22px] leading-tight tracking-[-0.02em]">You played {m.san}</h2>
        <p className="text-pretty">{m.why}</p>
      </FishSays>
      {m.line.length > 0 && <Button onClick={onShow}>{label}</Button>}
      <div>
        <div className="flex justify-between text-sm text-muted">
          <span>Move</span>
          <span>Win chance</span>
        </div>
        {m.best && <MoveRow tone="best" label="Best move" san={m.best.san} win={m.before} />}
        <MoveRow tone={m.best ? "played" : "best"} dashed={!!m.best} label={m.best ? "Your move" : "Your move, and the best one"} san={m.san} win={m.after} />
        {m.alt && <MoveRow tone="alt" label="Also good" san={m.alt.san} win={m.alt.win} />}
        {m.only && <p className="pt-1 text-muted">Only good move in this position.</p>}
      </div>
    </>
  );
}

/** Any other move: what was played and how it changed the reviewed player's chances. */
export function MoveBody({ ply, no, result, player, before, after }: {
  ply: Ply;
  no: number;
  result: MoveResult;
  /** Opponent's name, or null for your own move. */
  player: string | null;
  before: number;
  after: number;
}) {
  const { type } = result;
  const better = result.better && notate({ san: result.better, color: ply.color });
  const [from, to] = [Math.round(before), Math.round(after)];
  const gift = player && (type === "blunder" || type === "missed" || type === "mistake");
  return (
    <FishSays mood={gift ? "wow" : "calm"}>
      <TypeLine type={type} no={no} />
      <h2 className="mb-1 text-[22px] leading-tight tracking-[-0.02em] break-words">{player ?? "You"} played {ply.san}</h2>
      <p>
        {better ? `${better} was ${type === "good" ? "slightly " : ""}better.` : type === "best" ? "The engine agrees with this move." : ""}{" "}
        {from === to ? `Your winning chances stay at ${to}%.` : `Your winning chances go from ${from}% to ${to}%.`}
      </p>
    </FishSays>
  );
}

export function MoveList({ plies, types, current, onPick }: { plies: Ply[]; types: MoveType[]; current: number; onPick: (ply: number) => void }) {
  const list = useRef<HTMLDivElement>(null);
  // Follow the current move inside the list without scrolling the page.
  useEffect(() => {
    const box = list.current;
    const item = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && item) box.scrollTop = item.offsetTop - box.clientHeight / 2 + item.clientHeight / 2;
  }, [current]);
  return (
    <details open className="rounded-[10px] border border-line px-3.5">
      <summary className="flex min-h-12.5 list-none items-center justify-between font-medium">
        Details
        <Icon name="down" size={20} />
      </summary>
      <div className="flex flex-col gap-2.5 pb-4">
        <div ref={list} role="group" aria-label="All moves" className="relative grid max-h-[214px] grid-cols-[2.25rem_1fr_1fr] items-center gap-1 overflow-y-auto p-1">
          {plies.map((p, i) => {
            const type = types[i];
            const fill = type && FILL[type];
            return (
              <Fragment key={i}>
                {(p.color === "w" || i === 0) && <span className="text-muted">{p.fen.split(" ")[5]}.</span>}
                {i === 0 && p.color === "b" && <span />}
                <button
                  type="button"
                  onClick={() => onPick(i)}
                  aria-current={i === current || undefined}
                  aria-label={fill ? `${p.san}, ${TYPE_NAME[type]}` : p.san}
                  className={cn(
                    "flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 text-left font-medium",
                    fill ? cn(fill, "font-semibold") : "hover:bg-raise",
                    i === current && (fill ? "ring-3 ring-white ring-inset" : "bg-raise ring-2 ring-gold ring-inset"),
                  )}
                >
                  {p.san}
                  {fill && <FillIcon type={type} />}
                </button>
              </Fragment>
            );
          })}
        </div>
        <p className="text-[15px] text-muted">Analyzed by Stockfish 19 in your browser.</p>
      </div>
    </details>
  );
}
