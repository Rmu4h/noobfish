import type { Color } from "chess.js";
import { BOOK } from "./book-data";
import { bookHash } from "./book-hash.mjs";
import type { ParsedGame } from "./game";

let known: Set<number> | undefined;

/** Whether a position is part of a named opening line. */
export function inBook(fen: string): boolean {
  if (!known) {
    known = new Set();
    const bytes = atob(BOOK);
    for (let i = 0; i < bytes.length; i += 6) {
      let hash = 0;
      for (let j = i; j < i + 6; j++) hash = hash * 256 + bytes.charCodeAt(j);
      known.add(hash);
    }
  }
  return known.has(bookHash(fen));
}

/** Per player: how many moves led to a known opening position, and the last such move. */
export function bookMoves({ plies, fens }: ParsedGame): Record<Color, { count: number; last: number | null }> {
  const found: Record<Color, { count: number; last: number | null }> = { w: { count: 0, last: null }, b: { count: 0, last: null } };
  plies.forEach((p, i) => {
    if (!inBook(fens[i + 1])) return;
    found[p.color].count++;
    found[p.color].last = i;
  });
  return found;
}
