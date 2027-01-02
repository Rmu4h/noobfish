import type { Rating } from "@/lib/analysis/analyze";
import { markOf } from "@/lib/analysis/rules";
import { inBook } from "@/lib/chess/book";
import { notate, type LineStep } from "@/lib/chess/game";
import { ARROW } from "@/lib/arrow";
import { FishSays } from "../fish";
import { MoveTypeIcon } from "../icons";
import { Button } from "../ui/button";
import { MOOD, MoveRow } from "./move-details";
import { TYPE_NAME } from "./win-graph";

/** What a move the visitor tried on the board is worth. */
export function OwnMove({ step, rating, opponent, mine, onClose }: {
  step: LineStep;
  /** Missing while the engine is still looking. */
  rating: Rating | "failed" | undefined;
  /** Opponent's name, or null for your own move. */
  opponent: string | null;
  /** Turns the mover's winning chances into yours. */
  mine: (win: number) => number;
  /** Returns to the game. Left out when the main button does the same. */
  onClose?: () => void;
}) {
  const known = rating === "failed" ? undefined : rating;
  const mark = known && markOf(known.move.type, inBook(step.fen));
  const best = known?.move.best;
  const [from, to] = known ? [Math.round(mine(known.before)), Math.round(mine(known.after))] : [0, 0];
  // The texts speak to the player who moved, so only your own moves are explained.
  const why = opponent ? null : known?.moment?.why;
  const mood = !known ? (rating ? "oops" : "think") : MOOD[known.move.type];
  return (
    <>
      <div aria-live="polite">
        <FishSays mood={opponent && mood !== "think" ? "calm" : mood} size={80} compact>
          <div className="flex items-center gap-1.5 font-bold">
            {mark && <MoveTypeIcon type={mark} size={20} />}
            {mark ? TYPE_NAME[mark] : rating ? "Not rated" : "Checking"} · your line
          </div>
          <h1 className="mt-0.5 mb-1 text-[21px] leading-[1.2] tracking-[-0.02em] break-words">If {opponent ? `${opponent} plays` : "you play"} {step.san}</h1>
          <p className="leading-[1.4] text-pretty">
            {!known ? (rating ? "Your browser couldn’t run the chess engine. Closing other tabs can help." : "Stockfish is looking at this move.") : why ?? (
              <>
                {mark === "book" && "This is known opening theory. "}
                {best ? `${notate({ san: best.san, color: step.color })} is ${known.move.type === "good" ? "slightly " : ""}better. ` : known.move.type === "best" ? "The engine agrees with this move. " : ""}
                {from === to ? `Your winning chances stay at ${to}%.` : `Your winning chances go from ${from}% to ${to}%.`}
              </>
            )}
          </p>
        </FishSays>
      </div>
      <div className="flex flex-col gap-1.5">
        {best && <MoveRow color={ARROW.best} label="Best move" san={best.san} win={from} />}
        {mark && <MoveRow color={`var(--color-${mark})`} label={opponent ? "Their move" : "Your move"} san={step.san} win={to} />}
        {onClose && <Button className="min-h-11 wide:min-h-10" onClick={onClose}>Back to the game</Button>}
      </div>
    </>
  );
}
