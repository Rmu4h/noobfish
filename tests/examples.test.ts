import { Chess } from "chess.js";
import { afterAll, beforeAll, expect, test } from "vitest";
import { analyzeGame } from "@/lib/analysis/analyze";
import type { UciEngine } from "@/lib/analysis/engine";
import { parsePgn, uciOf } from "@/lib/chess/game";
import { BLUNDER_EXAMPLES, BRILLIANT_EXAMPLES, MATE_PUZZLES, MISS_EXAMPLES, readExample, REVIEW_EXAMPLES } from "@/lib/examples";
import { sacrificeAccepted } from "@/lib/chess/material";
import { startNodeEngine } from "./helpers";

let engine: UciEngine;
beforeAll(async () => {
  engine = await startNodeEngine();
});
afterAll(() => engine.quit());

const all = Object.entries({ miss: MISS_EXAMPLES, blunder: BLUNDER_EXAMPLES, brilliant: BRILLIANT_EXAMPLES, review: REVIEW_EXAMPLES }).flatMap(
  ([guide, examples]) => Object.entries(examples).map(([name, source]) => [`${guide}: ${name}`, source] as [string, Parameters<typeof readExample>[0]]),
);

test.each(all)("the article example %s is what the article says", async (_, source) => {
  const game = parsePgn(source.pgn);
  const analysis = await analyzeGame(game, engine);
  const last = game.plies.length - 1;
  const { color } = game.plies[last];
  expect(analysis.moves[last].type).toBe(source.type);
  const wins = analysis.wins.slice(-3).map((w) => (color === "w" ? w : 100 - w));
  // The engine's number moves a little with the time it gets.
  // In a decided position it moves more: a forced win climbs from about 92 to 100 as the search gets deeper.
  source.wins.forEach((win, i) => expect(Math.abs(wins[i] - win)).toBeLessThanOrEqual(win > 90 || win < 10 ? 10 : 5));

  const example = readExample(source);
  expect(example.better).toHaveLength(source.better.length);
  expect(example.played).toHaveLength(source.next.length + 1);
  if (!source.better.length) return;
  const [shown] = await engine.search(game.startFen, [...game.plies.slice(0, last).map((p) => p.uci), source.better[0]], { lines: 1, depth: 14, ms: 600 });
  // After a mating move there is nothing left to search.
  if (shown) expect(100 - shown.win).toBeGreaterThanOrEqual(source.wins[1] - 5);
});

test("the unmarked mate in the brilliant guide is a sacrifice and ends in checkmate", () => {
  const { played } = readExample(BRILLIANT_EXAMPLES.winning);
  expect(sacrificeAccepted(readExample(BRILLIANT_EXAMPLES.winning).fen, played[0].uci)?.san).toBe("Rxg8");
  expect(played.at(-1)!.san).toBe("Nf7#");
  expect(readExample(BRILLIANT_EXAMPLES.queen).played.at(-1)!.san).toBe("Nd5#");
});

test.each(MATE_PUZZLES)("the puzzle $fen has exactly one mate in one", ({ fen, mate }) => {
  const mates = new Chess(fen).moves({ verbose: true }).filter((m) => m.san.endsWith("#"));
  expect(mates.map(uciOf)).toEqual([mate]);
});
