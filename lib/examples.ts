import type { Color } from "chess.js";
import type { MoveType } from "./analysis/rules";
import { parsePgn, playLine, type LineStep } from "./chess/game";

/** A position for an article. Its last move is the one the article talks about. */
type Source = {
  pgn: string;
  type: MoveType;
  /** Winning chances of the player who moved: before the opponent's last move, before this one, and after it. */
  wins: [number, number, number];
  /** UCI moves from the same position. After a good move: another reply to it, or nothing. */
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

export const BRILLIANT_EXAMPLES = {
  queen: {
    pgn: "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5",
    type: "brilliant",
    wins: [54, 70, 71],
    better: ["f3e5", "d6e5", "d1g4"],
    next: ["g4d1", "c4f7", "e8e7", "c3d5"],
  },
  guarded: {
    pgn: "1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 Nc6 5. Nxe5",
    type: "blunder",
    wins: [54, 54, 17],
    better: ["h2h3", "g4f3", "d1f3"],
    next: ["c6e5"],
  },
  winning: {
    pgn: '[SetUp "1"]\n[FEN "r4rk1/ppp3pp/7N/8/2Q5/8/PP1q1PPP/6K1 b - - 0 26"]\n\n26... Kh8 27. Qg8+',
    type: "best",
    wins: [100, 100, 100],
    better: [],
    next: ["f8g8", "h6f7"],
  },
} satisfies Record<string, Source>;

/** Two moments of one invented game: 1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 and so on, won by White on move 28. */
export const REVIEW_EXAMPLES = {
  fork: {
    pgn: '[SetUp "1"]\n[FEN "1r1q1rk1/2p2p1p/2pbn1p1/4p2P/p1N1P3/P2P1Q2/1PP2PP1/R1B1K2R b KQ - 0 17"]\n\n17... Nd4 18. Qg3',
    type: "blunder",
    wins: [71, 69, 31],
    better: ["f3d1", "g6g5", "c1e3"],
    next: ["d4c2", "e1e2", "c2a1"],
  },
  queen: {
    pgn: '[SetUp "1"]\n[FEN "1r1qrbk1/2p4p/2p3PR/4N2Q/p3Pp2/P2P4/1P3PP1/n1B2K2 b - - 0 24"]\n\n24... Qxd3+ 25. Kg1',
    type: "missed",
    wins: [20, 97, 42],
    better: ["e5d3"],
    next: ["e8e5"],
  },
} satisfies Record<string, Source>;

export type MatePuzzle = {
  fen: string;
  /** The only mating move, UCI. */
  mate: string;
  rating: number;
  time: "blitz" | "rapid";
};

/** Real positions from the Lichess games behind /learn/missed-mate-in-one. The player to move chose another move. */
export const MATE_PUZZLES: MatePuzzle[] = [
  { fen: "r1bq1n1k/pp3Q1B/4p2P/2ppb1p1/8/2P1P1B1/PP3P2/R3K2R w KQ - 3 23", mate: "f7g8", rating: 2295, time: "rapid" },
  { fen: "3r2k1/1p3pp1/2p3p1/8/r1b3R1/4B3/1bPN1P1P/3K2R1 b - - 7 32", mate: "a4a1", rating: 2705, time: "blitz" },
  { fen: "2k5/2p2p2/2b5/P6p/1P3p1P/2P4K/2r5/8 b - - 0 35", mate: "c6d7", rating: 2413, time: "blitz" },
];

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
