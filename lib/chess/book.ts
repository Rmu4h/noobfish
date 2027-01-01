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

/** The last move of each player that led to a known opening position. */
export function lastBookMoves({ plies, fens }: ParsedGame): number[] {
  const found = plies.flatMap((_, i) => (inBook(fens[i + 1]) ? [i] : []));
  return (["w", "b"] as const).flatMap((color) => found.findLast((i) => plies[i].color === color) ?? []);
}
