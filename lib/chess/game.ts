import { Chess, DEFAULT_POSITION, type Color, type Move } from "chess.js";

export type Ply = {
  san: string;
  uci: string;
  color: Color;
  /** Position before the move. */
  fen: string;
};

export type ParsedGame = {
  startFen: string;
  plies: Ply[];
  /** plies.length + 1 positions, starting with startFen. */
  fens: string[];
};

export const uciOf = (m: Pick<Move, "from" | "to" | "promotion">) => m.from + m.to + (m.promotion ?? "");

export function parsePgn(pgn: string): ParsedGame {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const history = chess.history({ verbose: true });
  const startFen = history[0]?.before ?? chess.getHeaders().FEN ?? DEFAULT_POSITION;
  return {
    startFen,
    plies: history.map((m) => ({ san: m.san, uci: uciOf(m), color: m.color, fen: m.before })),
    fens: [startFen, ...history.map((m) => m.after)],
  };
}

export type LineStep = { san: string; uci: string; color: Color; fen: string };

/** Plays UCI moves from a position. Stops at the first move that is not legal. */
export function playLine(fen: string, ucis: string[]): LineStep[] {
  const chess = new Chess(fen);
  const steps: LineStep[] = [];
  for (const uci of ucis) {
    try {
      const m = chess.move(uci);
      steps.push({ san: m.san, uci, color: m.color, fen: m.after });
    } catch {
      break;
    }
  }
  return steps;
}

export const moveNumber = (fen: string) => Number(fen.split(" ")[5]);
/** Opponent-of-White style notation: Black's moves are written with a leading ellipsis. */
export const notate = (s: { san: string; color: Color }) => (s.color === "b" ? "…" : "") + s.san;

/** Moves a visitor tried on the board instead of the ones in the game. */
export type Variation = {
  /** Index in `fens` of the game position it starts from. */
  from: number;
  steps: LineStep[];
};

/** The game up to a position, continued with other moves. */
export function branch(game: ParsedGame, from: number, ucis: string[]): ParsedGame {
  const steps = playLine(game.fens[from], ucis);
  const fens = [...game.fens.slice(0, from + 1), ...steps.map((s) => s.fen)];
  return {
    startFen: game.startFen,
    plies: [...game.plies.slice(0, from), ...steps.map(({ san, uci, color }, i) => ({ san, uci, color, fen: fens[from + i] }))],
    fens,
  };
}
