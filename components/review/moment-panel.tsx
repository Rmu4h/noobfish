import type { KeyMoment } from "@/lib/analysis/analyze";
import type { MoveType } from "@/lib/analysis/rules";
import { notate, type Ply } from "@/lib/chess/game";
import { cn } from "@/lib/utils";
import { FishSays } from "../fish";
import { Icon } from "../icons";
import { Button } from "../ui/button";
import { TYPE_NAME } from "./win-graph";

const MOOD = { blunder: "oops", missed: "missed", brilliant: "wow" } as const;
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

export function MomentBody({ moment: m, step, browsing, onShow, graph }: {
  moment: KeyMoment;
  step: number;
  /** True while the board shows a move picked from the full list. */
  browsing: boolean;
  onShow: () => void;
  graph: React.ReactNode;
}) {
  const next = m.line[step];
  const label = browsing ? "Back to this moment" : !next ? "Back to your move" : `${step ? "Next" : "Show me"}: ${notate(next)}`;
  return (
    <>
      <FishSays mood={MOOD[m.type]}>
        <div className="text-[15px] font-semibold">{`${TYPE_NAME[m.type]} · move ${m.no}`}</div>
        <h2 className="mb-1 text-[22px] leading-tight tracking-[-0.02em]">You played {m.san}</h2>
        <p className="text-pretty">{m.why}</p>
      </FishSays>
      {(m.line.length > 0 || browsing) && <Button onClick={onShow}>{label}</Button>}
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
      {graph}
    </>
  );
}

const DOT: Partial<Record<MoveType, string>> = { brilliant: "bg-brilliant", missed: "bg-missed", blunder: "bg-blunder", mistake: "bg-mistake" };

export function MoveList({ plies, types, current, onPick }: { plies: Ply[]; types: MoveType[]; current: number; onPick: (ply: number) => void }) {
  return (
    <details className="rounded-[10px] border border-line px-3.5">
      <summary className="flex min-h-12.5 list-none items-center justify-between font-medium">
        Details
        <Icon name="down" size={20} />
      </summary>
      <div className="flex flex-col gap-2.5 pb-4">
        <div role="group" aria-label="All moves" className="grid max-h-[214px] grid-cols-2 gap-1 overflow-y-auto p-1">
          {plies.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPick(i)}
              aria-current={i === current || undefined}
              className={cn("flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-left hover:bg-raise", i === current && "bg-raise", i === 0 && p.color === "b" && "col-start-2")}
            >
              <span className="w-6.5 text-muted">{p.color === "w" || i === 0 ? `${p.fen.split(" ")[5]}.` : ""}</span>
              <span className="font-medium">{p.san}</span>
              <span className={cn("size-2.5 rounded-full", types[i] && DOT[types[i]])} />
            </button>
          ))}
        </div>
        <p className="text-[15px] text-muted">Analyzed by Stockfish 19 in your browser.</p>
      </div>
    </details>
  );
}
