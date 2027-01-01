import type { Color } from "chess.js";
import { useMemo } from "react";
import { summarize, type Analysis, type KeyMoment } from "@/lib/analysis/analyze";
import { clockUse, estimateRating, gradeOf, skills, type Grade, type Skill } from "@/lib/analysis/profile";
import { MOVE_TYPES, type MoveType } from "@/lib/analysis/rules";
import type { bookMoves } from "@/lib/chess/book";
import { readClocks, showTime, startingTime } from "@/lib/chess/clock";
import { notate, type ParsedGame } from "@/lib/chess/game";
import type { GameRecord, Outcome } from "@/lib/chesscom/api";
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

export function AccuracyCard({ analysis, plies, side, me, opponent }: {
  analysis: Analysis;
  plies: ParsedGame["plies"];
  side: Color;
  me: string;
  opponent: string;
}) {
  const other = side === "w" ? "b" : "w";
  return (
    <div className="flex flex-none gap-6 rounded-xl bg-soft px-4 py-2.5">
      <Accuracy label="You" name={me} color={side} value={summarize(analysis, plies, side).accuracy} />
      <Accuracy label={opponent} name={opponent} color={other} value={summarize(analysis, plies, other).accuracy} />
    </div>
  );
}

const SKILLS: { id: Skill; name: string }[] = [
  { id: "opening", name: "Opening" },
  { id: "tactics", name: "Tactics" },
  { id: "strategy", name: "Strategy" },
  { id: "endgame", name: "Endgame" },
];
/** Grades borrow the marks of the move types. */
const GRADE: Record<Grade, { mark: MoveType; name: string }> = {
  great: { mark: "best", name: "Great" },
  good: { mark: "good", name: "Good" },
  shaky: { mark: "mistake", name: "Shaky" },
  weak: { mark: "blunder", name: "Weak" },
};

function GradeCell({ grade, children }: { grade: Grade | null; children?: React.ReactNode }) {
  if (!grade) return <td className="text-center text-muted"><span aria-hidden>–</span><span className="sr-only">Not enough moves</span></td>;
  return (
    <td>
      <span className="flex items-center justify-center gap-1.5 font-semibold tabular-nums" title={GRADE[grade].name}>
        <MoveTypeIcon type={GRADE[grade].mark} size={20} />
        <span className="sr-only">{GRADE[grade].name},</span>
        {children}
      </span>
    </td>
  );
}

const heading = "text-left font-medium";

/** Everything that is measured for both players, side by side. */
export function Comparison({ analysis, record, game, book, side }: {
  analysis: Analysis;
  record: GameRecord;
  game: ParsedGame;
  book: ReturnType<typeof bookMoves>;
  side: Color;
}) {
  const { plies } = game;
  const time = startingTime(record.timeControl);
  const clocks = useMemo(() => readClocks(record.pgn, game.plies), [record.pgn, game.plies]);
  const pair = (record.white.rating + record.black.rating) / 2;
  const columns = [side, side === "w" ? "b" : "w"].map((color) => {
    const player = color === "w" ? record.white : record.black;
    const { counts, accuracy } = summarize(analysis, plies, color as Color);
    const moves = Object.values(counts).reduce((a, b) => a + b, 0);
    return {
      color,
      counts,
      rating: accuracy === null ? null : estimateRating(accuracy, moves, pair),
      skills: skills(analysis, plies, color as Color),
      clock: time && clocks && clockUse({ analysis, plies, color: color as Color, clocks, ...time, lostOnTime: player.result === "timeout" }),
    };
  });
  const opponent = side === "w" ? record.black.name : record.white.name;
  const number = "text-center font-display text-[17px] font-extrabold";
  const section = (title: string) => (
    <tr>
      <th scope="rowgroup" colSpan={3} className="border-t border-line pt-3 pb-1 text-left font-display text-[17px] font-extrabold">{title}</th>
    </tr>
  );
  return (
    <>
      <table className="w-full table-fixed border-collapse">
        <caption className="sr-only">Both players compared</caption>
        <thead className="text-sm text-muted">
          <tr>
            <td />
            <th scope="col" className="w-21 font-medium">You</th>
            <th scope="col" className="w-25 truncate font-medium">{opponent}</th>
          </tr>
        </thead>
        <tbody>
          {MOVE_TYPES.map((t) => (
            <tr key={t} className="h-[30px]">
              <th scope="row" className={heading}>
                <span className="flex items-center gap-3">
                  <MoveTypeIcon type={t} size={22} />
                  {TYPE_NAME[t]}
                </span>
              </th>
              {columns.map((c, i) => <td key={c.color} className={cn(number, i > 0 && "text-muted")}>{c.counts[t]}</td>)}
            </tr>
          ))}
          <tr className="h-[30px]">
            <th scope="row" className={heading}>
              <span className="flex items-center gap-3">
                <MoveTypeIcon type="book" size={22} />
                Book moves
              </span>
            </th>
            {columns.map((c, i) => <td key={c.color} className={cn(number, i > 0 && "text-muted")}>{book[c.color as Color].count}</td>)}
          </tr>
        </tbody>
        <tbody>
          <tr aria-hidden><td colSpan={3} className="h-2.5" /></tr>
          <tr className="border-t border-line">
            <th scope="row" className={cn(heading, "py-3 leading-tight")}>
              <span className="font-display text-[17px] font-extrabold">Played like</span>
              <span className="block text-sm font-normal text-muted">Rough rating for this game</span>
            </th>
            {columns.map((c, i) => (
              <td key={c.color} className="text-center">
                <span className={cn("inline-block min-w-17 rounded-lg px-2 py-1 font-display text-[19px] font-extrabold", i ? "bg-soft" : "bg-ink text-white")}>
                  {c.rating ?? "–"}
                </span>
              </td>
            ))}
          </tr>
        </tbody>
        <tbody>
          {section("Skills")}
          {SKILLS.map(({ id, name }) => (
            <tr key={id} className="h-[34px]">
              <th scope="row" className={heading}>{name}</th>
              {columns.map((c) => {
                const value = c.skills[id];
                return <GradeCell key={c.color} grade={value === null ? null : gradeOf(id, Math.round(value))}>{value !== null && Math.round(value)}</GradeCell>;
              })}
            </tr>
          ))}
          {columns[0].clock && (
            <tr className="h-[34px]">
              <th scope="row" className={heading}>Time per move</th>
              {columns.map((c) => (
                <GradeCell key={c.color} grade={c.clock ? c.clock.grade : null}>{c.clock && showTime(c.clock.perMove)}</GradeCell>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      <details className="group flex-none text-[15px]">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold underline hover:decoration-2">How is this counted?</summary>
        <dl className="flex flex-col gap-1.5 pb-1 text-muted [&_dt]:inline [&_dt]:font-semibold [&_dt]:text-ink [&_dd]:inline">
          <div><dt>Book moves: </dt><dd>moves that reach a position from a named opening. They also count as one of the types above. Only the last one of each player is marked in the list.</dd></div>
          <div><dt>Played like: </dt><dd>how accurate the moves were next to games of rated players, mixed with both ratings. One game is a small sample.</dd></div>
          <div><dt>Opening: </dt><dd>accuracy in the first 10 moves.</dd></div>
          <div><dt>Tactics: </dt><dd>accuracy where a capture, check or promotion was played or was best.</dd></div>
          <div><dt>Strategy: </dt><dd>accuracy in all other moves after the opening.</dd></div>
          <div><dt>Endgame: </dt><dd>accuracy once six or fewer pieces are left, not counting kings and pawns.</dd></div>
          {columns[0].clock && <div><dt>Time per move: </dt><dd>the average from the game’s clock. The mark drops with every serious error made on the last 10% of the starting time, and after a loss on time.</dd></div>}
        </dl>
      </details>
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
      className="flex min-h-14 flex-none items-center gap-3 rounded-xl border-[1.5px] border-control bg-white px-3.5 py-1 text-left hover:border-ink"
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
