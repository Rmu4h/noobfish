import { afterAll, beforeAll, expect, test } from "vitest";
import { rateLastMove } from "@/lib/analysis/analyze";
import type { UciEngine } from "@/lib/analysis/engine";
import { branch, parsePgn } from "@/lib/chess/game";
import { SAMPLE_PGN, startNodeEngine } from "./helpers";

let engine: UciEngine;
beforeAll(async () => {
  engine = await startNodeEngine();
});
afterAll(() => engine.quit());

const game = parsePgn(SAMPLE_PGN);
const rate = (from: number, ...ucis: string[]) => rateLastMove(branch(game, from, ucis), engine);

test("a branch keeps the game before it and replaces the rest", () => {
  const b = branch(game, 2, ["f2f4", "e5f4"]);
  expect(b.plies.map((p) => p.san)).toEqual(["e4", "e5", "f4", "exf4"]);
  expect(b.fens).toHaveLength(5);
  b.plies.forEach((p, i) => expect(p.fen).toBe(b.fens[i]));
  expect(branch(game, 0, ["d2d4"]).plies.map((p) => p.san)).toEqual(["d4"]);
});

test("rates a move that was not played, by either side", async () => {
  // White's queen walks into a capture instead of 7. Qg3.
  const mine = await rate(12, "g4g6");
  expect(mine.move.type).toBe("blunder");
  expect(mine.moment?.why).toContain("isn’t safe on g6");
  expect(mine.after).toBeLessThan(mine.before);
  // Black takes it: the best move, seen from Black's side.
  const theirs = await rate(12, "g4g6", "h7g6");
  expect(theirs.move.type).toBe("best");
  expect(theirs.move.best).toBeNull();
  expect(theirs.after).toBeGreaterThan(80);
});

test("rates a move the same way as the full analysis does", async () => {
  // 25. Kg1 misses the queen on d3. Calling it a missed chance takes the position before Black's gift.
  const { move, moment } = await rateLastMove(branch(game, 48, [game.plies[48].uci]), engine);
  expect(move.type).toBe("missed");
  expect(moment?.best?.san).toBe("Nxd3");
});

test("a mating move is the best move and ends the line", async () => {
  const scholars = parsePgn("1. e4 e5 2. Bc4 Nc6 3. Qh5 d6 *");
  const r = await rateLastMove(branch(scholars, 5, ["g8f6", "h5f7"]), engine);
  expect(r.move.type).toBe("best");
  expect(r.after).toBe(100);
});
