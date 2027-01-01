import type { Color } from "chess.js";
import { summarize, type Analysis, type KeyMoment } from "@/lib/analysis/analyze";
import { MOVE_TYPES } from "@/lib/analysis/rules";
import { notate, type ParsedGame } from "@/lib/chess/game";
import type { Outcome } from "@/lib/chesscom/api";
import { cn } from "@/lib/utils";
import { Fish } from "../fish";
import { Icon, MoveTypeIcon } from "../icons";
import { TYPE_NAME } from "./win-graph";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** The result of the game in one sentence, from the chances of the reviewed player. */
function story(outcome: Outcome, wins: number[]): string {
  const low = Math.min(...wins);
  const high = Math.max(...wins);
  if (outcome === "Won") return low < 30 ? "You won, but it got shaky along the way" : "You won, and you were rarely in trouble";
  if (outcome === "Lost") return high > 70 ? "You lost a game you were winning" : "You lost this one";
  return high > 70 ? "A draw, though you had winning chances" : low < 30 ? "A draw you had to fight for" : "An even game that ended in a draw";
}

export function Verdict({ outcome, wins, count }: { outcome: Outcome; wins: number[]; count: number }) {
  return (
    <div className="flex items-center gap-4">
      <Fish mood={count ? "calm" : "wow"} width={88} />
      <div>
        <h1 className="text-[clamp(21px,2vw,25px)] leading-[1.15] tracking-[-0.03em] text-balance">
          {count ? story(outcome, wins) : "No blunders. Nice swim."}
        </h1>
        <p className="mt-1 text-muted">
          {count
            ? `${WORDS[count] ?? count} ${count === 1 ? "moment is" : "moments are"} worth a look.`
            : "You didn’t throw anything away or miss a big chance in this game."}
        </p>
      </div>
    </div>
  );
}

export function PlayerBadge({ name, color, size = 32 }: { name: string; color: Color; size?: number }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size }}
      className={cn("flex flex-none items-center justify-center rounded-lg border font-bold uppercase", color === "w" ? "border-control bg-white text-ink" : "border-ink bg-ink text-white")}
    >
      {name[0]}
    </span>
  );
}

function Accuracy({ label, name, color, value }: { label: string; name: string; color: Color; value: number | null }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2 text-[15px] font-semibold">
        <PlayerBadge name={name} color={color} size={26} />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 font-display text-4xl leading-[1.05] font-extrabold tracking-[-0.03em]">{value === null ? "–" : value.toFixed(1)}</div>
      <div aria-hidden className="my-1 h-1.5 overflow-hidden rounded-md bg-[#d5dbe5]">
        <div className="h-full bg-ink" style={{ width: `${value ?? 0}%` }} />
      </div>
      <div className="text-sm text-muted">Accuracy</div>
    </div>
  );
}

export function Comparison({ analysis, plies, side, me, opponent }: {
  analysis: Analysis;
  plies: ParsedGame["plies"];
  side: Color;
  me: string;
  opponent: string;
}) {
  const other = side === "w" ? "b" : "w";
  const you = summarize(analysis, plies, side);
  const them = summarize(analysis, plies, other);
  const number = "text-center font-display text-[17px] font-extrabold";
  return (
    <>
      <div className="flex gap-6 rounded-xl bg-soft px-4 py-2.5">
        <Accuracy label="You" name={me} color={side} value={you.accuracy} />
        <Accuracy label={opponent} name={opponent} color={other} value={them.accuracy} />
      </div>
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">Move types for both players</caption>
        <thead className="text-sm text-muted">
          <tr>
            <td />
            <th scope="col" className="w-19 font-medium">You</th>
            <th scope="col" className="w-27 truncate font-medium">{opponent}</th>
          </tr>
        </thead>
        <tbody>
          {MOVE_TYPES.map((t) => (
            <tr key={t} className="h-[30px]">
              <th scope="row" className="text-left font-medium">
                <span className="flex items-center gap-3">
                  <MoveTypeIcon type={t} size={22} />
                  {TYPE_NAME[t]}
                </span>
              </th>
              <td className={number}>{you.counts[t]}</td>
              <td className={cn(number, "text-muted")}>{them.counts[t]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** The move that cost the most, or the best find when nothing was lost. */
export function KeyMomentCard({ moments, onPick }: { moments: KeyMoment[]; onPick: (ply: number) => void }) {
  if (!moments.length) return null;
  const drop = (m: KeyMoment) => (m.type === "brilliant" ? -1 : m.before - m.after);
  const top = moments.reduce((a, b) => (drop(b) > drop(a) ? b : a));
  const move = `${top.no}. ${notate(top)}`;
  return (
    <button
      type="button"
      onClick={() => onPick(top.ply)}
      className="flex min-h-14 items-center gap-3 rounded-xl border-[1.5px] border-control bg-white px-3.5 py-1 text-left hover:border-ink"
    >
      <MoveTypeIcon type={top.type} size={26} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">Key moment</span>
        <strong className="block leading-snug">
          {top.type === "brilliant"
            ? `${move} was a brilliant sacrifice`
            : `${move} took your win chance from ${Math.round(top.before)}% to ${Math.round(top.after)}%`}
        </strong>
      </span>
      <Icon name="forward" />
    </button>
  );
}
