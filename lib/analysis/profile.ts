import type { Color } from "chess.js";
import { moveNumber, type ParsedGame } from "@/lib/chess/game";
import type { Analysis } from "./analyze";
import { averageAccuracy, showAccuracy } from "./rules";

export type Skill = "opening" | "tactics" | "strategy" | "endgame";

/** Fewer moves than this say nothing about a skill. */
const MIN_MOVES = 3;
const OPENING_MOVES = 10;
/** Queens, rooks, bishops and knights of both players together. */
const ENDGAME_PIECES = 6;

const isForcing = (san: string | undefined) => !!san && /[x+#=]/.test(san);
const officers = (fen: string) => fen.split(" ")[0].replace(/[^qrbn]/gi, "").length;

/** Average accuracy of one player in each part of the game; null when there were too few such moves. */
export function skills(analysis: Analysis, plies: ParsedGame["plies"], color: Color): Record<Skill, number | null> {
  const found: Record<Skill, number[]> = { opening: [], tactics: [], strategy: [], endgame: [] };
  analysis.moves.forEach((move, i) => {
    const ply = plies[i];
    if (ply.color !== color) return;
    const opening = moveNumber(ply.fen) <= OPENING_MOVES;
    if (opening) found.opening.push(move.accuracy);
    if (officers(ply.fen) <= ENDGAME_PIECES) found.endgame.push(move.accuracy);
    // Tactics: a capture, check or promotion was played or should have been.
    if (isForcing(ply.san) || isForcing(move.best?.san)) found.tactics.push(move.accuracy);
    else if (!opening) found.strategy.push(move.accuracy);
  });
  const average = (list: number[]) => (list.length < MIN_MOVES ? null : showAccuracy(list.reduce((a, b) => a + b, 0) / list.length));
  return {
    opening: average(found.opening),
    tactics: average(found.tactics),
    strategy: average(found.strategy),
    endgame: average(found.endgame),
  };
}

export type Grade = "great" | "good" | "shaky" | "weak";

/** The quartiles of 112 players in 56 rated Chess.com games, rated 300 to 2300. */
const GRADES: Record<Skill, [great: number, good: number, shaky: number]> = {
  opening: [87, 81, 70],
  tactics: [84, 76, 60],
  strategy: [82, 71, 59],
  endgame: [95, 87, 66],
};

export function gradeOf(skill: Skill, accuracy: number): Grade {
  const [great, good, shaky] = GRADES[skill];
  return accuracy >= great ? "great" : accuracy >= good ? "good" : accuracy >= shaky ? "shaky" : "weak";
}

const SERIOUS = new Set(["mistake", "missed", "blunder"]);
/** Below this share of the starting time a player is in time trouble. */
const LOW_CLOCK = 0.1;

/** How a player used the clock: the average time per move, and how many serious errors came with little time. */
export function clockUse(o: {
  analysis: Analysis;
  plies: ParsedGame["plies"];
  color: Color;
  clocks: number[];
  base: number;
  increment: number;
  lostOnTime: boolean;
}): { perMove: number; rushed: number; grade: Grade } | null {
  const own = o.plies.flatMap((p, i) => (p.color === o.color && i < o.analysis.moves.length ? [i] : []));
  if (own.length < MIN_MOVES) return null;
  const rushed = own.filter((i) => o.clocks[i] < o.base * LOW_CLOCK && SERIOUS.has(o.analysis.moves[i].type)).length;
  const grade = o.lostOnTime || rushed > 2 ? "weak" : rushed === 2 ? "shaky" : rushed === 1 ? "good" : "great";
  const spent = o.base + o.increment * own.length - o.clocks[own[own.length - 1]];
  return { perMove: Math.max(0, spent / own.length), rushed, grade };
}

/**
 * Average move accuracy of this site's own analysis, before showAccuracy, against the players' ratings in 68 rated Lichess games
 * (136 players rated 900 to 2500, correlation 0.61): accuracy = 74.3 + 0.00874 × rating.
 */
const RATING_LINE = { base: 74.3, slope: 0.00874 };
/** Lichess numbers run higher, most of all for weaker players. An approximate conversion. */
const toChesscom = (lichess: number) => (lichess - 580) / 0.78;
const MIN_RATED_MOVES = 10;

/**
 * The rating this accuracy is typical for, averaged with the players' own rating, because accuracy
 * in a single game also depends on luck and on how hard the opponent made it. Rounded to 50.
 */
export function estimateRating(accuracy: number, moves: number, pairRating: number): number | null {
  if (moves < MIN_RATED_MOVES) return null;
  const typical = Math.min(2800, Math.max(200, toChesscom((averageAccuracy(accuracy) - RATING_LINE.base) / RATING_LINE.slope)));
  return Math.round((typical + pairRating) / 2 / 50) * 50;
}
