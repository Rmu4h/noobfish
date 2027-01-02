"use client";

import { useState } from "react";
import { playLine } from "@/lib/chess/game";
import type { MatePuzzle as Puzzle } from "@/lib/examples";
import { Board } from "./board";
import { Button } from "./ui/button";

/** A position with a mate in one. The visitor looks for it, then plays the answer on the board. */
export function MatePuzzle({ puzzle: { fen, mate, rating, time } }: { puzzle: Puzzle }) {
  const [open, setOpen] = useState(false);
  const [move] = playLine(fen, [mate]);
  const mover = move.color === "w" ? "White" : "Black";
  return (
    <figure className="flex flex-col gap-4 rounded-[14px] border border-edge p-3.5 wide:flex-row wide:p-4">
      <div className="min-w-0 wide:w-[420px] wide:flex-none">
        <Board
          fen={open ? move.fen : fen}
          side={move.color}
          order={[fen, move.fen]}
          marks={open ? [mate.slice(0, 2), mate.slice(2, 4)] : []}
          label={`${mover} to move and give checkmate in one`}
        />
      </div>
      <figcaption className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="font-bold">{mover} to move. Mate in one.</p>
        <p className="text-muted">Missed by a player rated {rating}, in a {time} game.</p>
        <p aria-live="polite">{open && <><strong>{move.san.replace("#", "")}</strong> is checkmate.</>}</p>
        <Button onClick={() => setOpen(!open)}>{open ? "Hide the answer" : "Show the answer"}</Button>
      </figcaption>
    </figure>
  );
}
