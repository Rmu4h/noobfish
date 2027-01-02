import { Chess, type Color } from "chess.js";
import { moveNumber, playLine, uciOf, type LineStep, type ParsedGame } from "@/lib/chess/game";
import { sacrificeAccepted } from "@/lib/chess/material";
import type { Engine, EngineLine, SearchOptions } from "./engine";
import { explainBrilliant, explainMistake } from "./explain";
import { classify, isKeyType, moveAccuracy, RULES, showAccuracy, type KeyType, type MoveType } from "./rules";

export type Suggestion = {
  san: string;
  uci: string;
  /** Winning chances of the player to move. */
  win: number;
  /** The moves the engine expects, starting with this one. */
  line: LineStep[];
};

/** How many moves of an engine line are kept to step through. */
const LINE_MOVES = 6;

function suggest(fen: string, line: EngineLine | undefined): Suggestion | null {
  const steps = line ? playLine(fen, line.moves.slice(0, LINE_MOVES)) : [];
  return line && steps.length ? { san: steps[0].san, uci: steps[0].uci, win: line.win, line: steps } : null;
}

export type KeyMoment = {
  /** Index of the move in the game. */
  ply: number;
  no: number;
  color: Color;
  type: KeyType | "mistake";
  san: string;
  uci: string;
  /** Winning chances of the player who moved. */
  before: number;
  after: number;
  /** null when the best move was played. */
  best: Suggestion | null;
  alt: Suggestion | null;
  /** True when no other move comes close to the best one. */
  only: boolean;
  why: string;
  /** "Show me" moves. They start before the played move when showing a missed win. */
  line: LineStep[];
};

export type MoveResult = {
  type: MoveType;
  accuracy: number;
  /** The engine's choice when the player picked another move. */
  best: Suggestion | null;
};

export type Analysis = {
  /** White's winning chance in every analyzed position. */
  wins: number[];
  moves: MoveResult[];
  moments: KeyMoment[];
  /** Explained like key moments, but not counted among them. */
  mistakes: KeyMoment[];
  done: boolean;
};

export const SCAN: SearchOptions = { lines: 1, depth: 14, ms: 600 };
/** Second, deeper look at moments worth showing. */
export const CHECK: SearchOptions = { lines: 2, depth: 17, ms: 1500 };

const forSide = (whiteWin: number, side: Color) => (side === "w" ? whiteWin : 100 - whiteWin);

/** Finished positions have no engine line, only a result (White's winning chance). */
function finalWin(chess: Chess): number | null {
  if (chess.isCheckmate()) return chess.turn() === "w" ? 0 : 100;
  return chess.isStalemate() || chess.isInsufficientMaterial() ? 50 : null;
}

/** What is known about one move once it has been checked. */
export type Rating = {
  move: MoveResult;
  /** Set for moves that changed the game, and for mistakes. */
  moment: KeyMoment | null;
  /** Winning chances of the player who moved. */
  before: number;
  after: number;
};

/** Rates moves of one game. Positions are evaluated first, then `rate` judges the move between two of them. */
function startRating({ plies, fens, startFen }: ParsedGame, engine: Engine) {
  const ucis = plies.map((p) => p.uci);
  const wins: number[] = [];
  const lines: EngineLine[][] = [];

  const evaluate = async (i: number, options: SearchOptions) => {
    const chess = new Chess(fens[i]);
    const over = finalWin(chess);
    if (over !== null) {
      wins[i] = over;
      lines[i] = [];
      return;
    }
    const found = await engine.search(startFen, ucis.slice(0, i), options);
    // The engine reports no line when a repetition or the 50-move rule ends the game.
    lines[i] = found;
    wins[i] = found[0] ? forSide(found[0].win, chess.turn()) : 50;
  };

  const judge = (i: number) => {
    const { color, uci, fen } = plies[i];
    const winBefore = forSide(wins[i], color);
    const winAfter = forSide(wins[i + 1], color);
    const isBest = lines[i][0]?.moves[0] === uci || (winAfter === 100 && !lines[i + 1].length);
    let accept: ReturnType<typeof sacrificeAccepted> = null;
    const type = classify({
      winEarlier: wins[i - 1] === undefined ? null : forSide(wins[i - 1], color),
      winBefore,
      winAfter,
      isBest,
      isSacrifice: () => (accept = sacrificeAccepted(fen, uci)) !== null,
    });
    return { type, winBefore, winAfter, isBest, accept: accept as ReturnType<typeof sacrificeAccepted> };
  };

  const rate = async (i: number): Promise<Rating> => {
    let verdict = judge(i);
    if (isKeyType(verdict.type) || verdict.type === "mistake") {
      // Telling a missed chance from a blunder takes the position one move earlier.
      if (i && wins[i - 1] === undefined) await evaluate(i - 1, SCAN);
      // Confirm with a deeper search before telling anyone they went wrong, or how badly.
      await evaluate(i, CHECK);
      await evaluate(i + 1, { ...CHECK, lines: 1 });
      verdict = judge(i);
      // A sacrifice only counts as brilliant when nothing simpler was about as good.
      const other = lines[i].find((l) => l.moves[0] !== plies[i].uci);
      if (verdict.type === "brilliant" && other && verdict.winAfter - other.win <= RULES.alternative)
        verdict = { ...verdict, type: verdict.isBest ? "best" : "good" };
    }
    const { type, winBefore, winAfter, isBest, accept } = verdict;
    const best = isBest ? null : suggest(plies[i].fen, lines[i][0]);
    let moment: KeyMoment | null = null;
    if (isKeyType(type) || type === "mistake") {
      const ply = plies[i];
      const [first, second] = lines[i];
      // The runner-up is the played move itself when the player found the best one.
      const close = !!second && first.win - second.win <= RULES.alternative;
      let explanation;
      if (type === "brilliant" && accept) {
        const uciAccept = uciOf(accept);
        const [step] = playLine(fens[i + 1], [uciAccept]);
        const chess = new Chess(step.fen);
        const follow = chess.isGameOver()
          ? []
          : await engine.search(startFen, [...ucis.slice(0, i + 1), uciAccept], { ...CHECK, lines: 1 });
        explanation = explainBrilliant(ply, step, follow[0] ?? null);
      } else {
        explanation = explainMistake({
          type: type === "missed" ? "missed" : "blunder",
          ply,
          afterFen: fens[i + 1],
          best: first,
          reply: lines[i + 1][0] ?? null,
          winBefore,
          winAfter,
        });
      }
      moment = {
        ply: i,
        no: moveNumber(ply.fen),
        color: ply.color,
        type,
        san: ply.san,
        uci: ply.uci,
        before: winBefore,
        after: winAfter,
        best,
        alt: best && close && second.moves[0] !== ply.uci ? suggest(ply.fen, second) : null,
        only: !close,
        why: explanation.why,
        line: explanation.line,
      };
    }
    const accuracy = moveAccuracy(isBest ? 0 : Math.max(0, winBefore - winAfter));
    return { move: { type, accuracy, best }, moment, before: winBefore, after: winAfter };
  };

  return { wins, evaluate, rate };
}

/** Rates only the last move of `game`, by the same rules as a whole game. */
export async function rateLastMove(game: ParsedGame, engine: Engine): Promise<Rating> {
  const { evaluate, rate } = startRating(game, engine);
  const last = game.plies.length - 1;
  await evaluate(last, SCAN);
  await evaluate(last + 1, SCAN);
  return rate(last);
}

export async function analyzeGame(
  game: ParsedGame,
  engine: Engine,
  onProgress: (a: Analysis) => void = () => {},
): Promise<Analysis> {
  const { wins, evaluate, rate } = startRating(game, engine);
  const moves: MoveResult[] = [];
  const moments: KeyMoment[] = [];
  const mistakes: KeyMoment[] = [];
  await evaluate(0, SCAN);
  for (let i = 0; i < game.plies.length; i++) {
    await evaluate(i + 1, SCAN);
    const { move, moment } = await rate(i);
    if (moment) (moment.type === "mistake" ? mistakes : moments).push(moment);
    moves.push(move);
    onProgress({ wins: wins.slice(0, i + 2), moves: [...moves], moments: [...moments], mistakes: [...mistakes], done: false });
  }
  return { wins, moves, moments, mistakes, done: true };
}

export function summarize(analysis: Analysis, plies: ParsedGame["plies"], color: Color) {
  const own = analysis.moves.filter((_, i) => plies[i].color === color);
  const counts: Record<MoveType, number> = { brilliant: 0, best: 0, good: 0, mistake: 0, missed: 0, blunder: 0 };
  own.forEach((m) => counts[m.type]++);
  const accuracy = own.length ? showAccuracy(own.reduce((sum, m) => sum + m.accuracy, 0) / own.length) : null;
  return { counts, accuracy };
}
