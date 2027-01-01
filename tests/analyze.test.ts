import { afterAll, beforeAll, expect, test } from "vitest";
import { analyzeGame, summarize, type Analysis } from "@/lib/analysis/analyze";
import type { UciEngine } from "@/lib/analysis/engine";
import { parsePgn, playLine } from "@/lib/chess/game";
import { SAMPLE_PGN, startNodeEngine } from "./helpers";

let engine: UciEngine;
beforeAll(async () => {
  engine = await startNodeEngine();
});
afterAll(() => engine.quit());

const game = parsePgn(SAMPLE_PGN);
let analysis: Analysis;

test("finds the key moments of the design's example game", async () => {
  const progress: number[] = [];
  analysis = await analyzeGame(game, engine, (a) => progress.push(a.moves.length));
  const white = analysis.moments.filter((m) => m.color === "w");
  expect(white.map((m) => [m.no, m.type, m.san])).toEqual([
    [5, "brilliant", "Nxe5"],
    [18, "blunder", "Qg3"],
    [24, "blunder", "Nxe5"],
    [25, "missed", "Kg1"],
  ]);
  expect(progress).toEqual(game.plies.map((_, i) => i + 1));
  expect(analysis.wins).toHaveLength(game.plies.length + 1);
  expect(analysis.wins.at(-1)).toBe(100);
});

test("explains them with facts from the board", () => {
  const why = (no: number) => analysis.moments.find((m) => m.no === no && m.color === "w")!;
  expect(why(5).why).toBe("You let your queen be taken. If …Bxd1, you force checkmate in 2, starting with Bxf7+.");
  expect(why(5).line.map((s) => s.san)).toEqual(["Bxd1", "Bxf7+", "Ke7", "Nd5#"]);
  expect(why(18).why).toContain("…Nxc2+ wins a pawn and attacks your king and rook at once.");
  expect(why(18).best?.san).toBe("Qd1");
  expect(why(25).why).toBe("Your opponent’s queen on d3 was there to take. Nxd3 wins it.");
  expect(why(25).line.map((s) => s.san)).toEqual(["Nxd3"]);
});

test("counts every move once per player", () => {
  for (const side of ["w", "b"] as const) {
    const { counts, accuracy } = summarize(analysis, game.plies, side);
    expect(Object.values(counts).reduce((a, b) => a + b)).toBe(game.plies.filter((p) => p.color === side).length);
    expect(accuracy).toBeGreaterThan(50);
    expect(accuracy).toBeLessThan(100);
  }
});

test("explains mistakes too, without counting them as key moments", () => {
  const total = analysis.moves.filter((m) => m.type === "mistake").length;
  expect(analysis.mistakes).toHaveLength(total);
  expect(analysis.moments.some((m) => m.type === "mistake")).toBe(false);
  for (const m of analysis.mistakes) expect(m.why).not.toBe("");
  for (const m of analysis.moves) expect(m.best === null).toBe(m.type === "best" || m.type === "brilliant");
});

test("keeps the engine's line for every move that had a better one", () => {
  analysis.moves.forEach((m, i) => {
    if (!m.best) return;
    const { line } = m.best;
    expect(line.length).toBeLessThanOrEqual(6);
    expect(line[0]).toMatchObject({ san: m.best.san, uci: m.best.uci, color: game.plies[i].color });
    // Every step is playable from the position before the move.
    expect(playLine(game.plies[i].fen, line.map((s) => s.uci))).toEqual(line);
  });
  const blunder = analysis.moments.find((m) => m.no === 18 && m.color === "w")!;
  expect(blunder.best!.line.length).toBeGreaterThan(1);
});
