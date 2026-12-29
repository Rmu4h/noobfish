import { afterAll, beforeAll, expect, test } from "vitest";
import { analyzeGame } from "@/lib/analysis/analyze";
import type { UciEngine } from "@/lib/analysis/engine";
import { parsePgn } from "@/lib/chess/game";
import { startNodeEngine } from "./helpers";

let engine: UciEngine;
beforeAll(async () => {
  engine = await startNodeEngine();
});
afterAll(() => engine.quit());

const run = (pgn: string) => analyzeGame(parsePgn(pgn), engine);

test("fool's mate: the blunder names the checkmate", async () => {
  const a = await run("1. f3 e5 2. g4 Qh4# 0-1");
  expect(a.wins.at(-1)).toBe(0);
  const blunder = a.moments.find((m) => m.san === "g4")!;
  expect(blunder.type).toBe("blunder");
  expect(blunder.why).toBe("This allows checkmate in one: …Qh4#.");
  expect(a.moves.at(-1)!.type).toBe("best");
});

test("a hanging piece is named with its square", async () => {
  const a = await run("1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5 5. Ng5 O-O 6. Qg4 Nxg4 0-1");
  const m = a.moments.find((x) => x.san === "Qg4")!;
  expect(m.type).toBe("blunder");
  expect(m.why).toBe("The queen isn’t safe on g4. …Nxg4 wins it.");
});

test("a draw by repetition does not break the analysis", async () => {
  const a = await run("1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8 1/2-1/2");
  expect(a.done).toBe(true);
  expect(a.wins).toHaveLength(9);
  expect(a.moments).toEqual([]);
});

test("a game from a custom position", async () => {
  const a = await run('[SetUp "1"]\n[FEN "6k1/5ppp/8/8/8/8/q4PPP/3R2K1 w - - 0 1"]\n\n1. Kf1 Kf8 *');
  const m = a.moments[0];
  expect(m.type).toBe("blunder");
  expect(m.why).toBe("You had checkmate in one: Rd8#.");
});

test("a common opening trick is not called brilliant", async () => {
  const a = await run("1. e4 e5 2. Nf3 Nc6 3. Nc3 Bc5 4. Nxe5 Nxe5 5. d4 Bd6 6. dxe5 Bxe5 *");
  expect(a.moments.filter((m) => m.type === "brilliant")).toEqual([]);
});

test("a recapture after a trade is not called a lost piece", async () => {
  const fen = "4r1k1/pp3pb1/2p3p1/q2bn1Bp/4p3/1PN4P/P2N1PP1/2Q1R1K1 w - - 4 28";
  const a = await run(`[SetUp "1"]\n[FEN "${fen}"]\n\n28. Nxd5 cxd5 *`);
  expect(a.moments.map((m) => m.why).join()).not.toContain("isn’t safe");
});
