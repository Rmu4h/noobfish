import { expect, test } from "vitest";
import { markOf } from "@/lib/analysis/rules";
import { bookMoves, inBook } from "@/lib/chess/book";
import { parsePgn } from "@/lib/chess/game";

test("marks the last theoretical move of each player", () => {
  // The Ruy Lopez up to 3...a6, then a move nobody named.
  const game = parsePgn("1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ke2 h5 5. Ke1 h4 *");
  expect(bookMoves(game)).toEqual({ w: { count: 3, last: 4 }, b: { count: 3, last: 5 } });
});

test("finds theory through another move order", () => {
  const last = (pgn: string) => parsePgn(pgn).fens.at(-1)!;
  expect(inBook(last("1. Nf3 Nc6 2. e4 e5 3. Bb5 *"))).toBe(true);
  expect(inBook(last("1. a3 a6 2. h3 h6 3. Ra2 Ra7 *"))).toBe(false);
});

test("an error or a brilliant move keeps its own mark", () => {
  expect(markOf("best", true)).toBe("book");
  expect(markOf("good", true)).toBe("book");
  expect(markOf("good", false)).toBe("good");
  expect(markOf("blunder", true)).toBe("blunder");
  expect(markOf("brilliant", true)).toBe("brilliant");
});
