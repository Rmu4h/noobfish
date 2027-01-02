"use client";

import type { Color } from "chess.js";
import { useEffect, useMemo, useState } from "react";
import { analyzeGame, type Analysis, type MoveResult, type Rating } from "@/lib/analysis/analyze";
import { startBrowserEngine } from "@/lib/analysis/engine";
import { markOf, type Mark } from "@/lib/analysis/rules";
import { inBook, lastBookMoves } from "@/lib/chess/book";
import { moveTimes } from "@/lib/chess/clock";
import { moveNumber, playLine, type LineStep, type ParsedGame, type Variation } from "@/lib/chess/game";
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
import { MoveList, type ListLine } from "./move-list";
import { OwnMove } from "./own-move";
import { AccuracyCard, Comparison, KeyMomentCard, PlayerBadge, Verdict } from "./overview";
import { useRatings } from "./use-ratings";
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
type View = { tab: Tab; ply: number; line: LineKey | "own" | null; step: number };

/** Moves the visitor tried, and the place in the review they left to do so. */
type Own = Variation & { tab: Tab; ply: number };

export function Review({ record, game, initialSide }: { record: GameRecord; game: ParsedGame; initialSide: Color }) {
  const { analysis, failed, retry } = useAnalysis(record, game);
  const [side, setSide] = useState(initialSide);
  const switchSide = () => {
    setSide(side === "w" ? "b" : "w");
    // A link does not say who is looking, so the first switch tells us which player the visitor is.
    if (!rememberedName()) rememberName((side === "w" ? record.black : record.white).name);
  };
  const [view, setView] = useState<View>({ tab: "overview", ply: 0, line: null, step: 0 });
  const [own, setOwn] = useState<Own | null>(null);
  const [early, setEarly] = useState(false);
  /** The position in which a piece is being moved. A running analysis must not change the board then. */
  const [held, setHeld] = useState<number | null>(null);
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
  const bestAt = (i: number) => (analysis.moments.find((m) => m.ply === i) ?? analysis.mistakes.find((m) => m.ply === i) ?? analysis.moves[i])?.best?.uci;
  const total = game.plies.length;
  const analyzed = analysis.moves.length;
  const moments = useMemo(() => analysis.moments.filter((m) => m.color === side), [analysis.moments, side]);
  const wins = useMemo(() => analysis.wins.map((w) => (side === "w" ? w : 100 - w)), [analysis.wins, side]);
  const waiting = (!analysis.done || held !== null) && !early;
  const reading = view.tab === "moves" && !waiting && !failed;
  const onOwn = reading && view.line === "own" && !!own;
  const onMoves = reading && (onOwn || ply < analyzed);

  const played = game.plies[ply];
  const result: MoveResult | undefined = analysis.moves[ply];
  const moment = useMemo(() => [...analysis.moments, ...analysis.mistakes].find((m) => m.ply === ply), [analysis, ply]);
  const lines: Record<LineKey, LineStep[] | undefined> = {
    best: (moment ? moment.best : result?.best)?.line,
    alt: moment?.alt?.line,
    why: moment?.line,
  };
  const line = (onMoves && view.line && (view.line === "own" ? own?.steps : lines[view.line])) || null;
  const shown = line?.[view.step];
  /** Turns the winning chances of the player who moved into those of the reviewed player. */
  const mineAs = (color: Color) => (win: number) => (color === side ? win : 100 - win);
  const mine = mineAs(played.color);

  const rated = useRatings(game, own);
  const ownRatings = rated.map((r, i): Rating | "failed" | undefined => {
    // The review has already named the best move here. A second look must not disagree with it.
    const known = i === 0 && own && r && r !== "failed" && r.move.type === "good" && bestAt(own.from) === own.steps[0].uci;
    return known ? { ...r, move: { ...r.move, type: "best", best: null } } : r;
  });
  const ownMarks = ownRatings.map((r, i) => (own && r && r !== "failed" ? markOf(r.move.type, inBook(own.steps[i].fen)) : undefined));

  /** Where the shown position stands: a position of the game, and the moves tried after it. */
  const place = (): Variation => {
    if (onOwn && own) return { from: own.from, steps: own.steps.slice(0, view.step + 1) };
    if (line) return { from: line[0].color === played.color ? ply : ply + 1, steps: line.slice(0, view.step + 1) };
    if (onMoves) return { from: ply + 1, steps: [] };
    if (waiting) return { from: held ?? analyzed, steps: [] };
    return { from: analysis.done && !moments.length ? total : 0, steps: [] };
  };
  /** Plays a move the visitor made on the board. */
  const play = (uci: string) => {
    const { from, steps } = place();
    setHeld(null);
    setEarly(true);
    // The move may be the next one already, in the open line or in the game.
    if (line?.[view.step + 1]?.uci === uci) return setView({ ...view, step: view.step + 1 });
    if (!steps.length && from < analyzed && game.plies[from].uci === uci) return open(from);
    const [step] = playLine(steps.at(-1)?.fen ?? game.fens[from], [uci]);
    if (!step) return;
    const back: Pick<Own, "tab" | "ply"> =
      onOwn && own ? own : onMoves ? { tab: "moves", ply } : waiting && from ? { tab: "moves", ply: from - 1 } : { tab: "overview", ply: 0 };
    const again = !steps.length && own?.from === from && own.steps[0].uci === uci;
    setOwn({ from, steps: again ? own.steps : [...steps, step], tab: back.tab, ply: back.ply });
    setView({ tab: "moves", ply: back.ply, line: "own", step: steps.length });
  };
  const leaveOwn = () => own && setView({ tab: own.tab, ply: own.ply, line: null, step: 0 });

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
    if (line[step]) setView({ ...view, step });
    else if (onOwn) leaveOwn();
    else setView({ ...view, line: null, step: 0 });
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
  const type = onMoves && !onOwn && result ? result.type : null;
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
    if (onOwn && own && shown) {
      fen = shown.fen;
      marks = squares(shown.uci);
      badge = ownMarks[view.step] ?? null;
      label = `Position after ${shown.san}`;
      // Until the move is rated, the bar keeps the last known chances.
      win = wins[own.from] ?? 50;
      for (let i = 0; i <= view.step; i++) {
        const r = ownRatings[i];
        if (r && r !== "failed") win = mineAs(own.steps[i].color)(r.after);
      }
      const now = ownRatings[view.step];
      const better = now && now !== "failed" && now.moment?.best;
      if (better) arrows = [{ uci: better.uci, color: ARROW.best }];
    } else if (line && shown) {
      fen = shown.fen;
      marks = squares(shown.uci);
      // Only the better move itself was rated, not the moves that follow it.
      if (view.step === 0 && view.line !== "why") badge = view.line === "best" ? "best" : "good";
      label = `Position after ${shown.san}`;
      // A line starts either before the played move or after it.
      win = view.line === "alt" && moment?.alt ? mine(moment.alt.win) : line[0].color === played.color ? before : after;
    } else if (result) {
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
  } else if (waiting && (held ?? analyzed)) showPly((held ?? analyzed) - 1);
  else if (analysis.done && !moments.length && total) showPly(total - 1);

  /** The visitor's line follows the shown move instead of replacing it. */
  const startsLater = onOwn && own!.from > ply;
  // Positions in playing order. A better line first takes the played move back.
  const order = useMemo(
    () => (line ? [game.fens[ply + 1], ...(line[0].color === played.color && !startsLater ? [played.fen] : []), ...line.map((s) => s.fen)] : game.fens),
    [game.fens, line, played, ply, startsLater],
  );

  const board = (
    <>
      <PlayerRow player={opponent} color={side === "w" ? "b" : "w"} />
      <BoardWithBar fen={fen} side={side} marks={marks} markColor={markColor} badge={badge} arrows={arrows} label={label} win={win} order={order} sound={sound && onMoves} stays={onMoves} onMove={failed ? undefined : play} onHold={(on) => setHeld(on && waiting ? (held ?? analyzed) : null)} />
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
        <Panel foot={analyzed > 0 && (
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
            <p className="text-muted">The analysis runs on your device, so keep this tab open. Meanwhile, you can move the pieces on the board and see how your own ideas are rated.</p>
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

  const tabs = <Tabs tab={onMoves ? "moves" : "overview"} onTab={(tab) => setView({ ...view, tab })} />;
  const progress = !analysis.done && (
    <p role="status" className="text-muted">Still analyzing: {Math.round((analyzed / total) * 100)}%.</p>
  );

  if (onMoves) {
    const last = ply === total - 1;
    const mover = line?.[view.step].color ?? played.color;
    const stuck = !line && !last && ply + 1 >= analyzed;
    const listed: ListLine[] = [];
    if (own) listed.push({
      at: Math.min(own.from, total - 1),
      steps: own.steps,
      marks: ownMarks,
      step: onOwn ? view.step : null,
      label: "Your own line",
      onStep: (step) => {
        if (!onOwn) setOwn({ ...own, tab: "moves" });
        setView({ tab: "moves", ply: own.ply, line: "own", step });
      },
    });
    const lineLabel = view.line === "why" ? "What the explanation shows" : `New line after ${line?.[0].san}`;
    if (line && !onOwn) listed.push({ at: ply, steps: line, step: view.step, label: lineLabel, onStep: (step) => setView({ ...view, step }) });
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
            {onOwn && shown ? (
              <OwnMove
                step={shown}
                rating={ownRatings[view.step]}
                opponent={mover === side ? null : opponent.name}
                mine={mineAs(mover)}
                onClose={line?.[view.step + 1] ? leaveOwn : undefined}
              />
            ) : result && <MoveDetails
              ply={played}
              result={result}
              lastBook={lastBook.includes(ply)}
              moment={moment}
              opponent={played.color === side ? null : opponent.name}
              before={before}
              after={after}
              mine={mine}
              line={line && view.line !== "own" ? view.line : null}
              steps={line}
              onLine={toggleLine}
            />}
            <MoveList
              plies={game.plies}
              moves={analysis.moves}
              book={lastBook}
              times={times}
              current={ply}
              lines={listed}
              onPick={open}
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
