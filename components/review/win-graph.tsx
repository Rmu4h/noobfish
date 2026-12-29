import type { KeyMoment } from "@/lib/analysis/analyze";
import type { MoveType } from "@/lib/analysis/rules";
import { cn } from "@/lib/utils";

const DOT: Partial<Record<MoveType, string>> = { blunder: "bg-[#D62839] rounded-full", missed: "bg-[#E07A1F] rounded-full", brilliant: "bg-[#6C35D1] rounded-[3px] rotate-45" };
export const TYPE_NAME: Record<MoveType, string> = {
  brilliant: "Brilliant", best: "Best", good: "Good", mistake: "Mistake", missed: "Missed chance", blunder: "Blunder",
};

/** Winning chances of the reviewed player, with a dot on each key moment. */
export function WinGraph({ wins, total, moments, current, onPick }: {
  wins: number[];
  /** Number of moves in the game, so a running analysis fills in from the left. */
  total: number;
  moments: KeyMoment[];
  /** Move shown on the board. */
  current: number | null;
  onPick: (ply: number) => void;
}) {
  const x = (i: number) => (i / Math.max(1, total)) * 400;
  const path = wins.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${(100 - w).toFixed(1)}`).join("");
  return (
    <div className="relative h-22 flex-none">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="Your winning chances through the game" className="absolute inset-0 size-full rounded-[10px] bg-soft">
        {wins.length > 0 && <path d={`${path}L${x(wins.length - 1).toFixed(1)} 100L0 100Z`} fill="#fff" />}
        <path d="M0 50H400" stroke="#6C8F80" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
      </svg>
      {current !== null && (
        <span aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-gold" style={{ left: `${x(current + 1) / 4}%` }} />
      )}
      {moments.map((m) => (
        <button
          key={m.ply}
          type="button"
          onClick={() => onPick(m.ply)}
          aria-label={`${TYPE_NAME[m.type]}, move ${m.no}`}
          aria-current={m.ply === current || undefined}
          className="absolute -mt-5 -ml-5 flex size-10 items-center justify-center"
          style={{ left: `${x(m.ply + 1) / 4}%`, top: `${Math.min(90, Math.max(10, 100 - (wins[m.ply + 1] ?? 50)))}%` }}
        >
          <span className={cn("block border-[2.5px] border-navy", DOT[m.type], m.ply === current ? "size-5 shadow-[0_0_0_3px_#FFC42E]" : "size-4")} />
        </button>
      ))}
    </div>
  );
}
