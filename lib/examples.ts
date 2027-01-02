import type { Color } from "chess.js";
import type { MoveType } from "./analysis/rules";
import { parsePgn, playLine, type LineStep } from "./chess/game";

/** A position for an article. Its last move is the one the article talks about. */
type Source = {
  pgn: string;
  type: MoveType;
  /** Winning chances of the player who moved: before the opponent's last move, before this one, and after it. */
  wins: [number, number, number];
  /** UCI moves from the same position. */
  better: string[];
  /** What follows the played move. */
  next: string[];
};

/** Invented games. tests/examples.test.ts checks every claim with the site's own analysis. */
export const MISS_EXAMPLES = {
  queen: {
    pgn: "1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nxe4 4. Qe2 Nf6 5. d4",
    type: "missed",
    wins: [56, 92, 49],
    better: ["e5c6", "f8e7", "c6d8", "e8d8"],
    next: ["d7d6"],
  },
  endgame: {
    pgn: '[SetUp "1"]\n[FEN "8/4k3/4P3/4K3/8/8/8/8 b - - 0 60"]\n\n60... Kd8 61. e7+',
    type: "missed",
    wins: [50, 98, 50],
    better: ["e5d6", "d8e8", "e6e7", "e8f7", "d6d7", "f7g6", "e7e8q"],
    next: ["d8e7"],
  },
  mate: {
    pgn: "1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Nc3",
    type: "blunder",
    wins: [47, 100, 4],
    better: ["h5f7"],
    next: ["f6h5"],
  },
} satisfies Record<string, Source>;

export const BLUNDER_EXAMPLES = {
  fork: {
    pgn: "1. e4 c5 2. d4 cxd4 3. Nf3 e5 4. Nxe5",
    type: "blunder",
    wins: [51, 52, 27],
    better: ["c2c3", "d4c3", "b1c3"],
    next: ["d8a5", "c2c3", "a5e5"],
  },
  backRank: {
    pgn: '[SetUp "1"]\n[FEN "2r3k1/p4ppp/8/8/8/8/5PPP/R5K1 b - - 0 30"]\n\n30... Rd8 31. Rxa7',
    type: "blunder",
    wins: [36, 49, 0],
    better: ["h2h4", "d8a8", "a1a6"],
    next: ["d8d1"],
  },
  quiet: {
    pgn: '[SetUp "1"]\n[FEN "8/4k3/4P3/3K4/8/8/8/8 w - - 0 60"]\n\n60. Ke5 Kd8',
    type: "blunder",
    wins: [50, 50, 3],
    better: ["e7e8", "e5f6", "e8f8", "e6e7", "f8e8", "f6e6"],
    next: ["e5d6", "d8e8", "e6e7", "e8f7", "d6d7", "f7g6", "e7e8q"],
  },
} satisfies Record<string, Source>;

export type Example = {
  fen: string;
  color: Color;
  type: MoveType;
  played: LineStep[];
  better: LineStep[];
  before: number;
  after: number;
};

export function readExample({ pgn, type, wins, better, next }: Source): Example {
  const last = parsePgn(pgn).plies.at(-1)!;
  return {
    fen: last.fen,
    color: last.color,
    type,
    played: playLine(last.fen, [last.uci, ...next]),
    better: playLine(last.fen, better),
    before: wins[1],
    after: wins[2],
  };
}
