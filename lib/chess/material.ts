import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";

export const VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

export const other = (c: Color): Color => (c === "w" ? "b" : "w");

/** Material the side to move wins by starting captures on one square (never negative). */
export function exchange(chess: Chess, square: Square): number {
  const target = chess.get(square);
  if (!target) return 0;
  const captures = chess.moves({ verbose: true }).filter((m) => m.to === square && m.captured);
  if (!captures.length) return 0;
  captures.sort((a, b) => VALUE[a.piece] - VALUE[b.piece]);
  chess.move(captures[0]);
  const gain = VALUE[target.type] - exchange(chess, square);
  chess.undo();
  return Math.max(0, gain);
}

/** Net material for the mover once recaptures on the same square are played out. */
export function captureGain(chess: Chess, move: Move): number {
  if (!move.captured) return 0;
  chess.move(move);
  const lost = exchange(chess, move.to);
  chess.undo();
  return VALUE[move.captured] - lost;
}

/** The most profitable capture for the side to move. */
export function bestCapture(chess: Chess, includePawns = true) {
  let best: { move: Move; gain: number } | null = null;
  for (const move of chess.moves({ verbose: true })) {
    if (!move.captured || (!includePawns && move.captured === "p")) continue;
    const gain = captureGain(chess, move);
    if (gain > 0 && (!best || gain > best.gain)) best = { move, gain };
  }
  return best;
}

export function balance(fen: string, color: Color): number {
  let sum = 0;
  for (const c of fen.split(" ")[0]) {
    const v = VALUE[c.toLowerCase() as PieceSymbol];
    if (!v || c.toLowerCase() === "k") continue;
    sum += (c < "a" ? "w" : "b") === color ? v : -v;
  }
  return sum;
}

/** Net material offered by a move: what the opponent can win back minus what the move took. */
function offered(chess: Chess, move: Move) {
  chess.move(move);
  const reply = bestCapture(chess, false);
  chess.undo();
  const taken = move.captured ? VALUE[move.captured] : 0;
  return { net: (reply?.gain ?? 0) - taken, reply: reply?.move ?? null };
}

/**
 * A real sacrifice: the move lets the opponent win at least two pawns' worth of
 * pieces, and some other move would not have. Returns the capture that accepts it.
 */
export function sacrificeAccepted(fen: string, uci: string): Move | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  const played = moves.find((m) => m.lan === uci);
  if (!played) return null;
  const offer = offered(chess, played);
  if (offer.net < 2 || !offer.reply) return null;
  const hadChoice = moves.some((m) => m !== played && offered(chess, m).net <= 1);
  return hadChoice ? offer.reply : null;
}

/** Enemy pieces a piece on `from` attacks and that are worth attacking, most valuable first. */
export function attackTargets(fen: string, from: Square): { type: PieceSymbol; square: Square }[] {
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece) return [];
  // The attacking piece must not simply be lost.
  if (chess.turn() !== piece.color && exchange(chess, from) > 0) return [];
  const targets: { type: PieceSymbol; square: Square }[] = [];
  for (const row of chess.board())
    for (const p of row) {
      if (!p || p.color === piece.color || p.type === "p") continue;
      if (!chess.attackers(p.square, piece.color).includes(from)) continue;
      const loose = chess.attackers(p.square, p.color).length === 0;
      if (p.type === "k" || VALUE[p.type] > VALUE[piece.type] || loose) targets.push({ type: p.type, square: p.square });
    }
  return targets.sort((a, b) => VALUE[b.type] - VALUE[a.type]);
}
