"use client";

import { useState } from "react";
import { ARROW } from "@/lib/arrow";
import { notate, type LineStep } from "@/lib/chess/game";
import type { Example } from "@/lib/examples";
import { cn } from "@/lib/utils";
import { Board } from "./board";
import { MoveTypeIcon } from "./icons";
import { TYPE_NAME } from "./review/win-graph";
import { Button } from "./ui/button";

type Line = "played" | "better";

/** A position from an article. The visitor can play out the move that was made and the better one, or the replies to a good move. */
export function ExampleBoard({ example, label }: { example: Example; label: string }) {
  const { fen, color, type, before, after } = example;
  const [view, setView] = useState<{ line: Line; step: number } | null>(null);
  const steps = view && example[view.line];
  const shown = steps && view ? steps[view.step] : null;
  const mover = color === "w" ? "White" : "Black";
  const good = type === "brilliant" || type === "best";
  const choose = (line: Line) => setView(view?.line === line ? null : { line, step: 0 });
  const go = (by: number) => view && setView(view.step + by < 0 ? null : { ...view, step: view.step + by });

  const row = (line: Line, name: string, move: LineStep, win?: number) => (
    <button
      type="button"
      aria-pressed={view?.line === line}
      onClick={() => choose(line)}
      className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-lg border-[1.5px] px-3 text-left hover:border-ink", view?.line === line ? "border-ink bg-soft" : "border-control")}
    >
      <MoveTypeIcon type={line === "better" && !good ? "best" : type} size={22} />
      <span className="flex-1">
        {name} <strong>{notate(move)}</strong>
      </span>
      {win !== undefined && <span className="text-muted">{win}%</span>}
    </button>
  );

  return (
    <figure className="flex flex-col gap-4 rounded-[14px] border border-edge p-3.5 wide:flex-row wide:p-4">
      <div className="min-w-0 wide:w-[420px] wide:flex-none">
        <Board
          fen={shown?.fen ?? fen}
          side={color}
          order={steps ? [fen, ...steps.map((s) => s.fen)] : [fen]}
          marks={shown ? [shown.uci.slice(0, 2), shown.uci.slice(2, 4)] : []}
          arrows={shown ? [] : [
            ...(good ? [] : [{ uci: example.better[0].uci, color: ARROW.best }]),
            { uci: example.played[0].uci, color: `var(--color-${type})`, dashed: !good },
          ]}
          label={label}
        />
      </div>
      <figcaption className="flex min-w-0 flex-1 flex-col gap-2.5">
        <p className="flex items-center gap-1.5 font-bold">
          <MoveTypeIcon type={type} size={20} />
          {TYPE_NAME[type]}
        </p>
        {good ? (
          <>
            <p className="text-muted">{mover} plays {notate(example.played[0])}. {mover}’s winning chance after it is {after}%. Pick a reply to see what follows.</p>
            {row("played", "If", example.played[1])}
            {example.better.length > 0 && row("better", "If", example.better[1])}
          </>
        ) : (
          <>
            <p className="text-muted">{mover} to move. Pick a move to play it on the board. The number is {mover}’s winning chance after it.</p>
            {row("played", "Played", example.played[0], after)}
            {row("better", "Better", example.better[0], before)}
          </>
        )}
        {steps && view && (
          <>
            <p aria-live="polite" className="leading-relaxed">
              {steps.map((s, i) => (
                <span key={s.fen} className={cn("mr-1.5 inline-block rounded px-1", i === view.step ? "bg-gold font-bold" : i > view.step && "text-muted")}>{notate(s)}</span>
              ))}
            </p>
            <div className="flex gap-2.5">
              <Button className="flex-1" onClick={() => go(-1)}>Back</Button>
              <Button className="flex-1" disabled={view.step === steps.length - 1} onClick={() => go(1)}>Next</Button>
            </div>
          </>
        )}
      </figcaption>
    </figure>
  );
}
