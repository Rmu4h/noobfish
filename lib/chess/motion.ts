import { Chess } from "chess.js";

export type TrackedPiece = { id: number; name: string; square: string; moved: boolean };
export type Tracked = { fen: string; pieces: TrackedPiece[]; taken: TrackedPiece[]; nextId: number };

const FILES = "abcdefgh";

export function readPieces(fen: string): { name: string; square: string }[] {
  const found: { name: string; square: string }[] = [];
  fen
    .split(" ")[0]
    .split("/")
    .forEach((row, r) => {
      let f = 0;
      for (const c of row) {
        if (/\d/.test(c)) f += Number(c);
        else found.push({ name: (c < "a" ? "w" : "b") + c.toUpperCase(), square: FILES[f++] + (8 - r) });
      }
    });
  return found;
}

const distance = (a: string, b: string) =>
  Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), a.charCodeAt(1) - b.charCodeAt(1));

/** Carries each piece's identity from one position to the next, so the board can slide it. */
export function track(previous: Tracked | null, fen: string): Tracked {
  const old = previous?.pieces ?? [];
  let nextId = previous?.nextId ?? 0;
  const left = new Set(old);
  const wanted = readPieces(fen);
  const match = new Map<(typeof wanted)[number], TrackedPiece>();
  const pair = (w: (typeof wanted)[number], p: TrackedPiece | undefined) => {
    if (!p) return;
    match.set(w, p);
    left.delete(p);
  };
  for (const w of wanted) pair(w, old.find((p) => p.name === w.name && p.square === w.square));
  const nearest = (w: (typeof wanted)[number], fits: (p: TrackedPiece) => boolean) =>
    [...left].filter(fits).sort((a, b) => distance(a.square, w.square) - distance(b.square, w.square))[0];
  for (const w of wanted) if (!match.has(w)) pair(w, nearest(w, (p) => p.name === w.name));
  // A promoted pawn becomes the new piece, and turns back when the move is undone.
  for (const w of wanted)
    if (!match.has(w))
      pair(w, nearest(w, (p) => p.name[0] === w.name[0] && (p.name[1] === "P" || w.name[1] === "P") && distance(p.square, w.square) < 2));
  const pieces = wanted.map((w) => {
    const from = match.get(w);
    return { ...w, id: from?.id ?? nextId++, moved: !!from && from.square !== w.square };
  });
  // Stable order: moving an element in the page would cut its transition short.
  pieces.sort((a, b) => a.id - b.id);
  return { fen, pieces, taken: [...left], nextId };
}

/** Longest stretch of moves that is played one by one. Longer jumps slide at once. */
const MAX_STEPS = 2;

/** Positions to show on the way from one to another, ending with the target. `order` lists positions as played. */
export function playback(order: string[], from: string, to: string): string[] {
  const a = order.indexOf(from);
  const b = order.indexOf(to);
  if (a < 0 || b < 0 || a === b || Math.abs(b - a) > MAX_STEPS) return [to];
  return b > a ? order.slice(a + 1, b + 1) : order.slice(b, a).reverse();
}

export type MoveSound = "move" | "capture" | "castle" | "check";

/** Half-moves played up to a position. */
const halfMoves = (fen: string) => {
  const [, turn, , , , number] = fen.split(" ");
  return Number(number) * 2 + (turn === "b" ? 1 : 0);
};

/** Which sound goes with the change from one shown position to the next. */
export function soundOf(order: string[], from: string, to: Tracked): MoveSound {
  const a = order.indexOf(from);
  // Steps back and long jumps are not moves of the game, so they get the plain sound.
  // A better line starts by taking the played move back, so the order alone does not tell.
  if (a < 0 || order[a + 1] !== to.fen || halfMoves(to.fen) < halfMoves(from)) return "move";
  if (new Chess(to.fen).inCheck()) return "check";
  if (to.taken.length) return "capture";
  return to.pieces.filter((p) => p.moved).length > 1 ? "castle" : "move";
}
