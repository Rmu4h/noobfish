import { afterAll, beforeAll, expect, test } from "vitest";
import { analyzeGame } from "@/lib/analysis/analyze";
import type { UciEngine } from "@/lib/analysis/engine";
import { parsePgn } from "@/lib/chess/game";
import { BLUNDER_EXAMPLES, MISS_EXAMPLES, readExample } from "@/lib/examples";
import { startNodeEngine } from "./helpers";

let engine: UciEngine;
beforeAll(async () => {
  engine = await startNodeEngine();
});
afterAll(() => engine.quit());

test.each(Object.entries({ ...MISS_EXAMPLES, ...BLUNDER_EXAMPLES }))("the article example %s is what the article says", async (_, source) => {
  const game = parsePgn(source.pgn);
  const analysis = await analyzeGame(game, engine);
  const last = game.plies.length - 1;
  const moment = analysis.moments.find((m) => m.ply === last)!;
  expect(moment.type).toBe(source.type);
  const wins = analysis.wins.slice(-3).map((w) => (moment.color === "w" ? w : 100 - w));
  // The engine's number moves a little with the time it gets.
  source.wins.forEach((win, i) => expect(Math.abs(wins[i] - win)).toBeLessThanOrEqual(5));

  const example = readExample(source);
  expect(example.better).toHaveLength(source.better.length);
  expect(example.played).toHaveLength(source.next.length + 1);
  const [shown] = await engine.search(game.startFen, [...game.plies.slice(0, last).map((p) => p.uci), source.better[0]], { lines: 1, depth: 14, ms: 600 });
  // After a mating move there is nothing left to search.
  if (shown) expect(100 - shown.win).toBeGreaterThanOrEqual(source.wins[1] - 5);
});
