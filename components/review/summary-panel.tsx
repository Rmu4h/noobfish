import type { Color } from "chess.js";
import { summarize, type Analysis } from "@/lib/analysis/analyze";
import { MOVE_TYPES, type MoveType } from "@/lib/analysis/rules";
import type { ParsedGame } from "@/lib/chess/game";
import type { Outcome } from "@/lib/chesscom/api";
import { cn } from "@/lib/utils";
import { MoveTypeIcon } from "../icons";

const NAME: Record<MoveType, string> = {
  brilliant: "Brilliant", best: "Best", good: "Good", mistake: "Mistake", missed: "Missed chance", blunder: "Blunder",
};
const COLOR: Record<MoveType, string> = {
  brilliant: "text-brilliant", best: "text-best", good: "text-good", mistake: "text-mistake", missed: "text-missed", blunder: "text-blunder",
};
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

export function verdict(outcome: Outcome, analysis: Analysis, side: Color): string {
  const count = analysis.moments.filter((m) => m.color === side).length;
  const wins = analysis.wins.map((w) => (side === "w" ? w : 100 - w));
  const low = Math.min(...wins);
  const high = Math.max(...wins);
  const story =
    outcome === "Won"
      ? low < 30 ? "You won, but it got shaky along the way." : "You won, and you were rarely in trouble."
      : outcome === "Lost"
        ? high > 70 ? "You lost a game you were winning." : "You lost this one."
        : high > 70 ? "A draw, though you had winning chances." : low < 30 ? "A draw you had to fight for." : "An even game that ended in a draw.";
  return `${story} ${WORDS[count] ?? count} ${count === 1 ? "moment is" : "moments are"} worth a look.`;
}

const number = "text-center font-display text-[17px] font-extrabold";

export function StatsTable({ analysis, plies, side, opponent }: { analysis: Analysis; plies: ParsedGame["plies"]; side: Color; opponent: string }) {
  const you = summarize(analysis, plies, side);
  const them = summarize(analysis, plies, side === "w" ? "b" : "w");
  const accuracy = (v: number | null) => (v === null ? "–" : v.toFixed(1));
  return (
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">Both players compared</caption>
      <thead>
        <tr className="text-[15px]">
          <td className="w-[38%]" />
          <th scope="col" className="pb-1.5 font-semibold">You</th>
          <td className="w-8.5" />
          <th scope="col" className="truncate pb-1.5 font-semibold">{opponent}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row" className="pt-1 pb-3.5 text-left font-medium">Accuracy</th>
          <td className={cn(number, "pt-1 pb-3.5")}>
            <span className="inline-block min-w-17 rounded-[7px] bg-white px-2 py-1 text-navy">{accuracy(you.accuracy)}</span>
          </td>
          <td />
          <td className={cn(number, "pt-1 pb-3.5")}>
            <span className="inline-block min-w-17 rounded-[7px] bg-raise px-2 py-1">{accuracy(them.accuracy)}</span>
          </td>
        </tr>
        {MOVE_TYPES.map((t, i) => (
          <tr key={t} className={cn("h-[37px]", i === 0 && "border-t border-line")}>
            <th scope="row" className="text-left font-medium">{NAME[t]}</th>
            <td className={cn(number, COLOR[t])}>{you.counts[t]}</td>
            <td><span className="flex justify-center"><MoveTypeIcon type={t} /></span></td>
            <td className={cn(number, COLOR[t])}>{them.counts[t]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
