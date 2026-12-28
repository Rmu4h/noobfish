"use client";

import type { Color } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { analyzeGame, type Analysis } from "@/lib/analysis/analyze";
import { startBrowserEngine } from "@/lib/analysis/engine";
import { moveNumber, type ParsedGame } from "@/lib/chess/game";
import { outcomeOf, type GameRecord, type Player } from "@/lib/chesscom/api";
import { loadReview, saveReview } from "@/lib/store";
import { cn } from "@/lib/utils";
import { BoardWithBar, type BoardArrow } from "../board";
import { Fish, FishSays } from "../fish";
import { Icon, MoveTypeIcon } from "../icons";
import { Panel, Stage } from "../layout";
import { Button, buttonVariants } from "../ui/button";
import { MomentBody, MoveList } from "./moment-panel";
import { StatsTable, verdict } from "./summary-panel";
import { TYPE_NAME, WinGraph } from "./win-graph";

const EMPTY: Analysis = { wins: [], moves: [], moments: [], done: false };

function PlayerRow({ player, color }: { player: Player; color: Color }) {
  return (
    <div className="flex min-h-11 items-center gap-2.5">
      <span aria-hidden className={cn("flex size-8.5 items-center justify-center rounded-[7px] font-semibold uppercase", color === "w" ? "bg-white text-navy" : "bg-navy text-white")}>
        {player.name[0]}
      </span>
      <span className="truncate font-semibold">{player.name}</span>
      <span className="text-muted">{player.rating}</span>
      <span className="ml-auto text-muted">{outcomeOf(player)}</span>
    </div>
  );
}

function useAnalysis(record: GameRecord, game: ParsedGame) {
  const [analysis, setAnalysis] = useState<Analysis>(EMPTY);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    let quit = () => {};
    (async () => {
      const saved = await loadReview(record);
      if (!live) return;
      if (saved) return setAnalysis(saved);
      const engine = await startBrowserEngine();
      quit = () => engine.quit();
      if (!live) return quit();
      const result = await analyzeGame(game, engine, (a) => live && setAnalysis(a));
      if (!live) return;
      setAnalysis(result);
      quit();
      await saveReview(record, result);
    })().catch((e) => {
      if (!live) return;
      console.error(e);
      setFailed(true);
    });
    return () => {
      live = false;
      quit();
    };
  }, [record, game, attempt]);
  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };
  return { analysis, failed, retry };
}

const squares = (uci: string) => [uci.slice(0, 2), uci.slice(2, 4)];

type View = { screen: "summary" } | { screen: "moment"; index: number; step: number; browse: number | null };

export function Review({ record, game, initialSide }: { record: GameRecord; game: ParsedGame; initialSide: Color }) {
  const { analysis, failed, retry } = useAnalysis(record, game);
  const [side, setSide] = useState(initialSide);
  const [view, setView] = useState<View>({ screen: "summary" });
  const [early, setEarly] = useState(false);

  const total = game.plies.length;
  const analyzed = analysis.moves.length;
  const moments = useMemo(() => analysis.moments.filter((m) => m.color === side), [analysis.moments, side]);
  const wins = useMemo(() => analysis.wins.map((w) => (side === "w" ? w : 100 - w)), [analysis.wins, side]);
  const open = (index: number) => setView({ screen: "moment", index: (index + moments.length) % moments.length, step: 0, browse: null });

  const [me, opponent] = side === "w" ? [record.white, record.black] : [record.black, record.white];
  const moment = view.screen === "moment" ? moments[view.index] : undefined;
  const waiting = !analysis.done && !early;

  // What the board shows.
  let fen = game.startFen;
  let win = wins[0] ?? 50;
  let marks: string[] = [];
  let arrows: BoardArrow[] = [];
  let label = "Starting position";
  const showPly = (ply: number) => {
    fen = game.fens[ply + 1];
    win = wins[ply + 1] ?? 50;
    marks = squares(game.plies[ply].uci);
    label = `Position after ${game.plies[ply].san}`;
  };
  if (view.screen === "moment" && moment) {
    if (view.browse !== null) showPly(view.browse);
    else if (view.step) {
      const s = moment.line[view.step - 1];
      fen = s.fen;
      marks = squares(s.uci);
      label = `Position after ${s.san}`;
      // The line continues either from the played move or from the position before it.
      win = moment.line[0].color === side ? moment.before : moment.after;
    } else {
      fen = game.plies[moment.ply].fen;
      win = moment.before;
      label = `Position before ${moment.san}`;
      arrows = [
        ...(moment.alt ? [{ uci: moment.alt.uci, kind: "alt" as const }] : []),
        ...(moment.best ? [{ uci: moment.best.uci, kind: "best" as const }] : []),
        { uci: moment.uci, kind: moment.best ? "played" : "best" },
      ];
    }
  } else if (waiting && analyzed) showPly(analyzed - 1);
  else if (analysis.done && !moments.length && total) showPly(total - 1);

  const board = (
    <>
      <PlayerRow player={opponent} color={side === "w" ? "b" : "w"} />
      <BoardWithBar fen={fen} side={side} marks={marks} arrows={arrows} label={label} win={win} />
      <PlayerRow player={me} color={side} />
    </>
  );
  const head = (
    <>
      <Fish width={36} />
      <h1 className="text-[17px]">Game review</h1>
    </>
  );

  if (failed)
    return (
      <Stage board={board} panel={
        <Panel head={head} foot={<Button variant="cta" size="xl" className="flex-1" onClick={retry}>Try again</Button>}>
          <FishSays mood="oops">
            <h2 className="text-[21px] leading-tight">The analysis stopped</h2>
            <p className="mt-0.5">Your browser couldn’t run the chess engine. Closing other tabs can help.</p>
          </FishSays>
        </Panel>
      } />
    );

  if (waiting) {
    const percent = Math.round((analyzed / Math.max(1, total)) * 100);
    const last = game.plies[Math.min(analyzed, total - 1)];
    return (
      <Stage board={board} panel={
        <Panel head={head} foot={moments.length > 0 && (
          <Button variant="cta" size="xl" className="flex-1" onClick={() => setEarly(true)}>See what’s ready</Button>
        )}>
          <FishSays mood="think">
            <h2 className="text-[21px] leading-tight">Looking for key moments</h2>
            <p className="mt-0.5">Move {moveNumber(last.fen)} of {moveNumber(game.plies[total - 1].fen)}</p>
          </FishSays>
          <div role="progressbar" aria-label="Analysis progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-xl bg-soft">
            <div className="h-full rounded-xl bg-gold transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </div>
          <p className="text-muted">The analysis runs on your device, so keep this tab open.</p>
          {moments.length > 0 && (
            <div className="border-t border-line pt-3.5">
              <h2 className="mb-2 font-sans text-base font-normal text-muted">Found so far</h2>
              <ul className="flex flex-col gap-2">
                {moments.map((m) => (
                  <li key={m.ply} className="flex items-center gap-2.5 font-medium">
                    <MoveTypeIcon type={m.type} />
                    {TYPE_NAME[m.type]}, move {m.no}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      } />
    );
  }

  const graph = (
    <WinGraph wins={wins} total={total} moments={moments} current={view.screen === "moment" ? view.index : null} onPick={open} />
  );
  const progress = !analysis.done && (
    <p role="status" className="text-muted">Still analyzing: {Math.round((analyzed / total) * 100)}%. More moments may appear.</p>
  );

  if (view.screen === "moment" && moment) {
    const { index, step, browse } = view;
    return (
      <Stage board={board} panel={
        <Panel
          head={
            <>
              <button type="button" onClick={() => setView({ screen: "summary" })} aria-label="Back to summary" className="flex size-11 items-center justify-center">
                <Icon name="back" />
              </button>
              <h1 className="mr-11 flex-1 text-center text-[17px]">Key moment {index + 1} of {moments.length}</h1>
            </>
          }
          foot={
            <>
              <Button onClick={() => open(index - 1)} aria-label="Previous key moment" className="w-15 px-0"><Icon name="back" /></Button>
              <Button variant="cta" size="xl" className="flex-1" onClick={() => open(index + 1)}>Next moment</Button>
            </>
          }
        >
          <MomentBody
            moment={moment}
            step={step}
            browsing={browse !== null}
            onShow={() => setView({ ...view, browse: null, step: browse !== null || !moment.line[step] ? 0 : step + 1 })}
            graph={graph}
          />
          <MoveList plies={game.plies} types={analysis.moves.map((m) => m.type)} current={browse ?? moment.ply} onPick={(ply) => setView({ ...view, browse: ply, step: 0 })} />
          {progress}
        </Panel>
      } />
    );
  }

  const clean = moments.length === 0;
  return (
    <Stage board={board} panel={
      <Panel head={head} foot={clean
        ? <a href="/games" className={cn(buttonVariants({ variant: "cta", size: "xl" }), "flex-1")}>Review another game</a>
        : <Button variant="cta" size="xl" className="flex-1" onClick={() => open(0)}>Start review</Button>}
      >
        <FishSays mood={clean ? "wow" : "calm"}>
          {clean ? (
            <>
              <h2 className="mb-1 text-[21px] leading-tight">No blunders. Nice swim.</h2>
              <p>You didn’t throw anything away or miss a big chance in this game.</p>
            </>
          ) : (
            <p className="text-[17px] text-pretty">{verdict(outcomeOf(me), analysis, side)}</p>
          )}
        </FishSays>
        {graph}
        <StatsTable analysis={analysis} plies={game.plies} side={side} opponent={opponent.name} />
        {progress}
        <button type="button" className="mt-auto min-h-11 text-link underline hover:text-ink" onClick={() => setSide(side === "w" ? "b" : "w")}>
          Review as {opponent.name} instead
        </button>
      </Panel>
    } />
  );
}
