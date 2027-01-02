"use client";

import type { Color } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { analyzeGame, type Analysis } from "@/lib/analysis/analyze";
import { startBrowserEngine } from "@/lib/analysis/engine";
import { markOf, type Mark } from "@/lib/analysis/rules";
import { lastBookMoves } from "@/lib/chess/book";
import { moveTimes } from "@/lib/chess/clock";
import { moveNumber, type LineStep, type ParsedGame } from "@/lib/chess/game";
import { outcomeOf, type GameRecord, type Player } from "@/lib/chesscom/api";
import { loadReview, rememberedName, rememberName, rememberSound, saveReview, soundIsOn } from "@/lib/store";
import { loadSounds } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { ARROW } from "@/lib/arrow";
import { BoardWithBar, type BoardArrow } from "../board";
import { FishSays } from "../fish";
import { Icon, MoveTypeIcon } from "../icons";
import { Panel, PanelBody, Stage } from "../layout";
import { Button } from "../ui/button";
import { MoveDetails, type LineKey } from "./move-details";
import { MoveList } from "./move-list";
import { AccuracyCard, Comparison, KeyMomentCard, PlayerBadge, Verdict } from "./overview";
import { TYPE_NAME, WinGraph } from "./win-graph";

const EMPTY: Analysis = { wins: [], moves: [], moments: [], mistakes: [], done: false };

function PlayerRow({ player, color }: { player: Player; color: Color }) {
  return (
    <div className="flex min-h-11 items-center gap-2.5">
      <PlayerBadge name={player.name} color={color} />
      <span className="truncate font-bold">{player.name}</span>
      <span className="text-on-muted">{player.rating}</span>
      <span className="ml-auto text-on-muted">{outcomeOf(player)}</span>
    </div>
  );
}

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "moves", label: "Moves" },
] as const;
type Tab = (typeof TABS)[number]["id"];

function Tabs({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  return (
    <div
      role="tablist"
      aria-label="Review"
      className="flex flex-none gap-1.5 rounded-t-[13px] border-b border-line bg-soft px-1.5 wide:px-3.5"
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const next = tab === "overview" ? "moves" : "overview";
        onTab(next);
        document.getElementById(`tab-${next}`)?.focus();
      }}
    >
      {TABS.map(({ id, label }) => (
        <button
          key={id}
          id={`tab-${id}`}
          type="button"
          role="tab"
          aria-selected={id === tab}
          aria-controls="review-panel"
          tabIndex={id === tab ? 0 : -1}
          onClick={() => onTab(id)}
          className={cn("flex min-h-13.5 items-center gap-2 border-b-3 px-3.5 font-semibold hover:text-ink", id === tab ? "border-gold text-ink" : "border-transparent text-muted")}
        >
          <Icon name={id} size={20} />
          {label}
        </button>
      ))}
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

/** `ply` is remembered on the overview, so the Moves tab returns to it. */
type View = { tab: Tab; ply: number; line: LineKey | null; step: number };

export function Review({ record, game, initialSide }: { record: GameRecord; game: ParsedGame; initialSide: Color }) {
  const { analysis, failed, retry } = useAnalysis(record, game);
  const [side, setSide] = useState(initialSide);
  const switchSide = () => {
    setSide(side === "w" ? "b" : "w");
    // A link does not say who is looking, so the first switch tells us which player the visitor is.
    if (!rememberedName()) rememberName((side === "w" ? record.black : record.white).name);
  };
  const [view, setView] = useState<View>({ tab: "overview", ply: 0, line: null, step: 0 });
  const [early, setEarly] = useState(false);
  const [sound, setSound] = useState(soundIsOn);
  useEffect(() => {
    if (sound) loadSounds();
  }, [sound]);
  const toggleSound = () => {
    setSound(!sound);
    rememberSound(!sound);
  };

  const lastBook = useMemo(() => lastBookMoves(game), [game]);
  const times = useMemo(() => moveTimes(record.timeControl, record.pgn, game), [record, game]);

  const { ply } = view;
  const total = game.plies.length;
  const analyzed = analysis.moves.length;
  const moments = useMemo(() => analysis.moments.filter((m) => m.color === side), [analysis.moments, side]);
  const wins = useMemo(() => analysis.wins.map((w) => (side === "w" ? w : 100 - w)), [analysis.wins, side]);
  const waiting = !analysis.done && !early;
  const onMoves = view.tab === "moves" && !waiting && !failed;

  const played = game.plies[ply];
  const result = analysis.moves[ply];
  const moment = useMemo(() => [...analysis.moments, ...analysis.mistakes].find((m) => m.ply === ply), [analysis, ply]);
  const lines: Record<LineKey, LineStep[] | undefined> = {
    best: (moment ? moment.best : result?.best)?.line,
    alt: moment?.alt?.line,
    why: moment?.line,
  };
  const line = (onMoves && view.line && lines[view.line]) || null;
  const shown = line?.[view.step];
  /** Turns the winning chances of the player who moved into those of the reviewed player. */
  const mine = (win: number) => (played.color === side ? win : 100 - win);

  /** Shows a move; going past either end returns to the overview. */
  const open = (to: number) => {
    if (to >= 0 && to < total && to >= analyzed) return;
    const outside = to < 0 || to >= total;
    setView({ tab: outside ? "overview" : "moves", ply: outside ? 0 : to, line: null, step: 0 });
  };
  const toggleLine = (key: LineKey) => setView({ ...view, line: view.line === key ? null : key, step: 0 });
  /** One step through the open line, or through the game. Leaving a line returns to its move. */
  const go = (by: 1 | -1) => {
    if (!line) return open(ply + by);
    const step = view.step + by;
    setView(line[step] ? { ...view, step } : { ...view, line: null, step: 0 });
  };
  useEffect(() => {
    if (!onMoves) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      // Arrow keys on the tabs switch tabs.
      if (e.target instanceof Element && e.target.closest("[role=tab]")) return;
      go(e.key === "ArrowRight" ? 1 : -1);
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The page takes the color of a blunder or a brilliant move, but not of the better line.
  // An opponent's blunder gets a softer color, so bright red always means your own.
  const type = onMoves ? result.type : null;
  const tone =
    (type === "blunder" || type === "brilliant") && (!line || view.line === "why")
      ? type === "blunder" && played.color !== side ? "opponent-blunder" : type
      : null;
  useEffect(() => {
    if (!tone) return;
    document.body.dataset.tone = tone;
    return () => {
      delete document.body.dataset.tone;
    };
  }, [tone]);

  const [me, opponent] = side === "w" ? [record.white, record.black] : [record.black, record.white];

  // What the board shows.
  let fen = game.startFen;
  let win = wins[0] ?? 50;
  let marks: string[] = [];
  let markColor: string | undefined;
  let badge: Mark | null = null;
  let arrows: BoardArrow[] = [];
  let label = "Starting position";
  const showPly = (i: number) => {
    fen = game.fens[i + 1];
    win = wins[i + 1] ?? 50;
    marks = squares(game.plies[i].uci);
    label = `Position after ${game.plies[i].san}`;
  };
  const before = moment ? mine(moment.before) : wins[ply];
  const after = moment ? mine(moment.after) : wins[ply + 1];
  if (onMoves) {
    if (line && shown) {
      fen = shown.fen;
      marks = squares(shown.uci);
      // Only the better move itself was rated, not the moves that follow it.
      if (view.step === 0 && view.line !== "why") badge = view.line === "best" ? "best" : "good";
      label = `Position after ${shown.san}`;
      // A line starts either before the played move or after it.
      win = view.line === "alt" && moment?.alt ? mine(moment.alt.win) : line[0].color === played.color ? before : after;
    } else {
      showPly(ply);
      badge = markOf(result.type, lastBook.includes(ply));
      if (moment) {
        win = after;
        // The better moves start from the squares before the played one.
        arrows = [
          ...(moment.alt ? [{ uci: moment.alt.uci, color: ARROW.alt }] : []),
          ...(moment.best ? [{ uci: moment.best.uci, color: ARROW.best }] : []),
        ];
      }
    }
    if (badge) markColor = `var(--color-${badge})`;
  } else if (waiting && analyzed) showPly(analyzed - 1);
  else if (analysis.done && !moments.length && total) showPly(total - 1);

  // Positions in playing order. A better line first takes the played move back.
  const order = useMemo(
    () => (line ? [game.fens[ply + 1], ...(line[0].color === played.color ? [played.fen] : []), ...line.map((s) => s.fen)] : game.fens),
    [game.fens, line, played, ply],
  );

  const board = (
    <>
      <PlayerRow player={opponent} color={side === "w" ? "b" : "w"} />
      <BoardWithBar fen={fen} side={side} marks={marks} markColor={markColor} badge={badge} arrows={arrows} label={label} win={win} order={order} sound={sound && onMoves} stays={onMoves} />
      <PlayerRow player={me} color={side} />
    </>
  );

  if (failed)
    return (
      <Stage board={board} panel={
        <Panel foot={<Button variant="cta" size="xl" className="flex-1" onClick={retry}>Try again</Button>}>
          <PanelBody>
            <FishSays mood="oops" size={88}>
              <h1 className="text-[21px] leading-tight">The analysis stopped</h1>
              <p className="mt-0.5">Your browser couldn’t run the chess engine. Closing other tabs can help.</p>
            </FishSays>
          </PanelBody>
        </Panel>
      } />
    );

  if (waiting) {
    const percent = Math.round((analyzed / Math.max(1, total)) * 100);
    const last = game.plies[Math.min(analyzed, total - 1)];
    return (
      <Stage board={board} panel={
        <Panel foot={moments.length > 0 && (
          <Button variant="cta" size="xl" className="flex-1" onClick={() => setEarly(true)}>See what’s ready</Button>
        )}>
          <PanelBody>
            <FishSays mood="think" size={88}>
              <h1 className="text-[21px] leading-tight">Looking for key moments</h1>
              <p className="mt-0.5">Move {moveNumber(last.fen)} of {moveNumber(game.plies[total - 1].fen)}</p>
            </FishSays>
            <div role="progressbar" aria-label="Analysis progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-3 flex-none overflow-hidden rounded-xl bg-line">
              <div className="h-full rounded-xl bg-gold transition-[width] duration-300" style={{ width: `${percent}%` }} />
            </div>
            <p className="text-muted">The analysis runs on your device, so keep this tab open.</p>
            {moments.length > 0 && (
              <div className="border-t border-line pt-3.5">
                <h2 className="mb-2 font-sans text-base font-normal text-muted">Found so far</h2>
                <ul className="flex flex-col gap-2">
                  {moments.map((m) => (
                    <li key={m.ply} className="flex items-center gap-2.5 font-bold">
                      <MoveTypeIcon type={m.type} size={22} />
                      {TYPE_NAME[m.type]}, move {m.no}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </PanelBody>
        </Panel>
      } />
    );
  }

  const tabs = <Tabs tab={view.tab} onTab={(tab) => setView({ ...view, tab })} />;
  const progress = !analysis.done && (
    <p role="status" className="text-muted">Still analyzing: {Math.round((analyzed / total) * 100)}%.</p>
  );

  if (onMoves) {
    const last = ply === total - 1;
    const stuck = !line && !last && ply + 1 >= analyzed;
    const lineLabel = view.line === "why" ? "What the explanation shows" : `New line after ${line?.[0].san}`;
    return (
      <Stage board={board} panel={
        <Panel
          tabs={tabs}
          foot={
            <>
              <Button key="previous" onClick={() => go(-1)} aria-label={line ? "Back one move in this line" : "Previous move"} className="min-h-14 w-15 flex-none px-0">
                <Icon name="back" />
              </Button>
              <Button key="next" variant="cta" size="lg" className="flex-1 text-[19px]" disabled={stuck} onClick={() => go(1)}>
                {line ? (line[view.step + 1] ? "Next in this line" : "Back to the game") : last ? "Back to overview" : stuck ? "Analyzing…" : "Next"}
              </Button>
              <Button key="sound" onClick={toggleSound} aria-label="Move sounds" aria-pressed={sound} title={sound ? "Turn move sounds off" : "Turn move sounds on"} className="min-h-14 w-15 flex-none px-0">
                <Icon name={sound ? "sound" : "muted"} />
              </Button>
            </>
          }
        >
          <PanelBody id="review-panel" role="tabpanel" aria-labelledby="tab-moves">
            <MoveDetails
              ply={played}
              result={result}
              lastBook={lastBook.includes(ply)}
              moment={moment}
              opponent={played.color === side ? null : opponent.name}
              before={before}
              after={after}
              mine={mine}
              line={line && view.line}
              steps={line}
              onLine={toggleLine}
            />
            <MoveList
              plies={game.plies}
              moves={analysis.moves}
              book={lastBook}
              times={times}
              current={ply}
              line={line}
              step={view.step}
              lineLabel={lineLabel}
              onPick={open}
              onStep={(step) => setView({ ...view, step })}
            />
            {progress}
          </PanelBody>
        </Panel>
      } />
    );
  }

  return (
    <Stage board={board} panel={
      <Panel tabs={tabs} foot={<Button key="start" variant="cta" size="lg" className="flex-1 text-[19px]" onClick={() => open(0)}>Start review</Button>}>
        <PanelBody id="review-panel" role="tabpanel" aria-labelledby="tab-overview">
          <Verdict outcome={outcomeOf(me)} wins={wins} count={moments.length} />
          <WinGraph wins={wins} total={total} moments={moments} onPick={open} />
          <AccuracyCard analysis={analysis} plies={game.plies} side={side} me={me.name} opponent={opponent.name} />
          <KeyMomentCard moments={moments} onPick={open} />
          <Comparison analysis={analysis} record={record} game={game} side={side} />
          {progress}
          <button type="button" className="mt-auto min-h-11 flex-none underline hover:decoration-2" onClick={switchSide}>
            Review as {opponent.name} instead
          </button>
        </PanelBody>
      </Panel>
    } />
  );
}
