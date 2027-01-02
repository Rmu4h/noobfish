import type { KeyMoment, MoveResult, Suggestion } from "@/lib/analysis/analyze";
import { markOf, type Mark, type MoveType } from "@/lib/analysis/rules";
import { moveNumber, notate, type LineStep, type Ply } from "@/lib/chess/game";
import { cn } from "@/lib/utils";
import { ARROW } from "@/lib/arrow";
import { FishSays, type Mood } from "../fish";
import { MoveTypeIcon } from "../icons";
import { Button } from "../ui/button";
import { TYPE_NAME } from "./win-graph";

/** Lines that can be stepped through: the two better moves, and what the explanation talks about. */
export type LineKey = "best" | "alt" | "why";

/** Moves marked with their own color, on the board and in the list. */
export const isMarked = (type: Mark) => type !== "best" && type !== "good";

export const MOOD: Record<MoveType, Mood> = { mistake: "think", blunder: "oops", missed: "missed", brilliant: "wow", best: "calm", good: "calm" };

export function MoveRow({ color, dashed, label, san, win, pressed, onClick }: {
  color: string;
  dashed?: boolean;
  label: string;
  san: string;
  win: number;
  pressed?: boolean;
  /** Opens the line that starts with this move. */
  onClick?: () => void;
}) {
  const body = (
    <>
      <svg viewBox="0 0 34 14" width="34" height="14" aria-hidden className="flex-none">
        <path d="M1 7H22" stroke={color} strokeWidth="4" strokeDasharray={dashed ? "7 3" : undefined} />
        <path d="M21 1L33 7L21 13Z" fill={color} />
      </svg>
      <span>{label}</span>
      <strong className="ml-auto text-[17px]">{san}</strong>
      <span className="w-11 text-right tabular-nums">{Math.round(win)}%</span>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden className="flex-none" fill={onClick ? "currentColor" : "none"}>
        <path d="M7 4.5v15L19.5 12Z" />
      </svg>
    </>
  );
  const row = "flex min-h-11 w-full items-center gap-3 rounded-[10px] wide:min-h-9 border-[1.5px] px-2.5 text-left";
  if (!onClick) return <div className={cn(row, "border-transparent")}>{body}</div>;
  return (
    <button type="button" onClick={onClick} aria-pressed={pressed} className={cn(row, pressed ? "border-best bg-[#eef8f2]" : "border-control bg-white hover:border-ink")}>
      {body}
    </button>
  );
}

export function MoveDetails({ ply, result, lastBook, moment, opponent, before, after, mine, line, steps, onLine }: {
  ply: Ply;
  result: MoveResult;
  /** This is the mover's last move from opening theory. */
  lastBook: boolean;
  /** Extra facts about moves that changed the game. */
  moment?: KeyMoment;
  /** Opponent's name, or null for your own move. */
  opponent: string | null;
  /** Your winning chances around the move. */
  before: number;
  after: number;
  /** Turns the mover's winning chances into yours. */
  mine: (win: number) => number;
  line: LineKey | null;
  steps: LineStep[] | null;
  onLine: (key: LineKey) => void;
}) {
  const { type } = result;
  const mark = markOf(type, lastBook);
  const no = moveNumber(ply.fen);
  const best = moment ? moment.best : result.best;
  const alt = moment?.alt ?? null;
  const [from, to] = [Math.round(before), Math.round(after)];
  const shown: Suggestion | null = line === "best" ? best : line === "alt" ? alt : null;
  // The texts speak to the player who moved, so only your own moves are explained.
  const why = opponent ? null : moment;
  // "Show me" continues from the played move, or starts over when a better move is the point.
  const showsBetter = why?.line[0]?.color === ply.color;

  return (
    <>
      <div aria-live="polite">
        {shown ? (
          <FishSays mood="calm" size={80} compact>
            <div className="flex items-center gap-1.5 font-bold">
              <MoveTypeIcon type={line === "best" ? "best" : "good"} size={20} />
              {line === "best" ? "Best line" : "Also good"} · from move {no}
            </div>
            <h1 className="mt-0.5 mb-1 text-[21px] leading-[1.2] tracking-[-0.02em] break-words">If {opponent ?? "you"} had played {shown.san}</h1>
            <p className="leading-[1.4] text-pretty">
              The line Stockfish expects, with strong play from both sides.{" "}
              {opponent ? `Your win chance in it is ${Math.round(mine(shown.win))}%.` : `You keep a ${Math.round(shown.win)}% win chance.`}
            </p>
          </FishSays>
        ) : (
          <FishSays mood={opponent && MOOD[type] !== "calm" && type !== "brilliant" ? "wow" : opponent ? "calm" : MOOD[type]} size={80} compact>
            <div className="flex items-center gap-1.5 font-bold">
              <MoveTypeIcon type={mark} size={20} />
              {TYPE_NAME[mark]} · move {no}
            </div>
            <h1 className="mt-0.5 mb-1 text-[21px] leading-[1.2] tracking-[-0.02em] break-words">{opponent ?? "You"} played {ply.san}</h1>
            <p className="leading-[1.4] text-pretty">
              {why ? why.why : (
                <>
                  {mark === "book" && `${opponent ? "Their" : "Your"} last move from known opening theory. `}
                  {best ? `${notate({ san: best.san, color: ply.color })} was ${type === "good" ? "slightly " : ""}better. ` : type === "best" ? "The engine agrees with this move. " : ""}
                  {from === to ? `Your winning chances stay at ${to}%.` : `Your winning chances go from ${from}% to ${to}%.`}
                </>
              )}
            </p>
          </FishSays>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        {best && <MoveRow color={ARROW.best} label="Best move" san={best.san} win={before} pressed={line === "best"} onClick={() => onLine("best")} />}
        {alt && <MoveRow color={ARROW.alt} label="Also good" san={alt.san} win={mine(alt.win)} pressed={line === "alt"} onClick={() => onLine("alt")} />}
        <MoveRow color={`var(--color-${mark})`} dashed={!!best && isMarked(type)} label={opponent ? "Their move" : "Your move"} san={ply.san} win={after} />
        {moment?.only && <p className="px-2.5 text-[15px] text-muted">Only good move in this position.</p>}
        {why && why.line.length > 0 && (
          <Button className="min-h-11 wide:min-h-10" onClick={() => onLine("why")}>
            {line === "why" && steps ? "Close this line" : showsBetter ? "Show me how" : "Show me what happens next"}
          </Button>
        )}
      </div>
    </>
  );
}
