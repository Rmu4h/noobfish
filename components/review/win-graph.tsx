import type { KeyMoment } from "@/lib/analysis/analyze";
import type { Mark } from "@/lib/analysis/rules";
import { MoveTypeIcon } from "../icons";

export const TYPE_NAME: Record<Mark, string> = {
  brilliant: "Brilliant", best: "Best", good: "Good", book: "Book move", mistake: "Mistake", missed: "Missed chance", blunder: "Blunder",
};

/** Winning chances of the reviewed player, with a mark on each key moment. */
export function WinGraph({ wins, total, moments, onPick }: {
  wins: number[];
  /** Number of moves in the game, so a running analysis fills in from the left. */
  total: number;
  moments: KeyMoment[];
  onPick: (ply: number) => void;
}) {
  const x = (i: number) => (i / Math.max(1, total)) * 400;
  const path = wins.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${(100 - w).toFixed(1)}`).join("");
  return (
    <div className="relative h-16.5 flex-none">
      <svg viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="Your winning chances through the game" className="absolute inset-0 size-full rounded-[10px] border border-control bg-[#c9d0dc]">
        {wins.length > 0 && <path d={`${path}L${x(wins.length - 1).toFixed(1)} 100L0 100Z`} fill="#fff" />}
        <path d="M0 50H400" stroke="var(--color-field)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      </svg>
      {moments.map((m) => (
        <button
          key={m.ply}
          type="button"
          onClick={() => onPick(m.ply)}
          aria-label={`${TYPE_NAME[m.type]}, move ${m.no}`}
          className="absolute -mt-4 -ml-4 flex size-8 items-center justify-center"
          style={{ left: `${x(m.ply + 1) / 4}%`, top: `${Math.min(86, Math.max(14, 100 - (wins[m.ply + 1] ?? 50)))}%` }}
        >
          <MoveTypeIcon type={m.type} size={18} />
        </button>
      ))}
    </div>
  );
}
