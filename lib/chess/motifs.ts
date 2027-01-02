import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { exchange, other, VALUE } from "./material";

export type Target = { type: PieceSymbol; square: Square };

const SLIDERS = new Set<PieceSymbol>(["b", "r", "q"]);

const pieces = (chess: Chess, color: Color) =>
  chess.board().flat().filter((p) => p !== null && p.color === color) as (Target & { color: Color })[];

/** The enemy piece that pins the piece on `square` to the king or queen behind it. */
export function pinOn(fen: string, square: Square): { by: Target; to: "k" | "q" } | null {
  const chess = new Chess(fen);
  const piece = chess.get(square);
  if (!piece || piece.type === "k") return null;
  const enemy = other(piece.color);
  const behind = pieces(chess, piece.color).filter((p) => (p.type === "k" || p.type === "q") && p.square !== square);
  const before = new Map(behind.map((p) => [p.square, chess.attackers(p.square, enemy)]));
  chess.remove(square);
  for (const to of ["k", "q"] as const)
    for (const target of behind.filter((p) => p.type === to)) {
      const by = chess.attackers(target.square, enemy).find((s) => !before.get(target.square)!.includes(s));
      const type = by && chess.get(by)!.type;
      if (!by || !type || !SLIDERS.has(type)) continue;
      // Losing a queen for an equal or bigger piece is a trade, not a pin.
      if (to === "q" && (type === "q" || VALUE[type] >= VALUE.q || VALUE[piece.type] >= VALUE.q)) continue;
      return { by: { type, square: by }, to };
    }
  return null;
}

/** A piece (not a pawn) that the piece on `from`, having just moved, pins safely. */
export function pinFrom(fen: string, from: Square): (Target & { to: "k" | "q" }) | null {
  const chess = new Chess(fen);
  const piece = chess.get(from);
  if (!piece || !SLIDERS.has(piece.type) || chess.turn() === piece.color || exchange(chess, from) > 0) return null;
  for (const p of pieces(chess, other(piece.color))) {
    if (p.type === "p" || p.type === "k") continue;
    const pin = pinOn(fen, p.square);
    if (pin?.by.square === from) return { type: p.type, square: p.square, to: pin.to };
  }
  return null;
}

/** An attack opened by a piece stepping out of the way: who attacks what. */
export function discovered(before: string, after: string, moved: Square): { by: Target; target: Target } | null {
  const [was, now] = [new Chess(before), new Chess(after)];
  const mover = now.get(moved);
  if (!mover) return null;
  for (const p of pieces(now, other(mover.color))) {
    if (p.type === "p") continue;
    const known = was.attackers(p.square, mover.color);
    for (const square of now.attackers(p.square, mover.color)) {
      const { type } = now.get(square)!;
      if (square === moved || known.includes(square) || !SLIDERS.has(type)) continue;
      const loose = now.attackers(p.square, p.color).length === 0;
      if (p.type === "k" || VALUE[p.type] > VALUE[type] || loose) return { by: { type, square }, target: p };
    }
  }
  return null;
}

/** Steps left to promotion for a pawn that no enemy pawn can stop; null for any other piece. */
export function passedPawn(fen: string, square: Square): number | null {
  const chess = new Chess(fen);
  const pawn = chess.get(square);
  if (pawn?.type !== "p") return null;
  const file = square.charCodeAt(0);
  const rank = Number(square[1]);
  const ahead = (r: number) => (pawn.color === "w" ? r > rank : r < rank);
  const stopped = pieces(chess, other(pawn.color)).some(
    (p) => p.type === "p" && Math.abs(p.square.charCodeAt(0) - file) <= 1 && ahead(Number(p.square[1])),
  );
  return stopped ? null : pawn.color === "w" ? 8 - rank : rank - 1;
}

export const castlingRights = (fen: string, color: Color) =>
  fen.split(" ")[2].replace(color === "w" ? /[^KQ]/g : /[^kq]/g, "").length;

export const hasQueens = (fen: string) => {
  const board = fen.split(" ")[0];
  return board.includes("q") && board.includes("Q");
};
