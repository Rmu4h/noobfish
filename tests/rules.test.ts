import { describe, expect, test } from "vitest";
import { parseInfo } from "@/lib/analysis/engine";
import { averageAccuracy, classify, cpToWin, moveAccuracy, showAccuracy } from "@/lib/analysis/rules";
import { sacrificeAccepted } from "@/lib/chess/material";

type Input = Parameters<typeof classify>[0];
const move = (o: Partial<Input>) =>
  classify({ winEarlier: 50, winBefore: 50, winAfter: 50, isBest: false, isSacrifice: () => false, ...o });

describe("classify", () => {
  test.each([
    [{ isBest: true }, "best"],
    [{ winAfter: 43 }, "good"],
    [{ winAfter: 42 }, "mistake"],
    [{ winAfter: 35 }, "blunder"],
    [{ winEarlier: 30, winAfter: 35 }, "missed"],
    [{ winEarlier: null, winAfter: 35 }, "blunder"],
    // The opponent's gift is not only missed: the player ends up far worse than before it.
    [{ winEarlier: 44, winBefore: 96, winAfter: 8 }, "blunder"],
    [{ winEarlier: 44, winBefore: 96, winAfter: 40 }, "missed"],
    [{ isBest: true, winAfter: 60, winBefore: 60, isSacrifice: (): boolean => true }, "brilliant"],
    [{ isBest: true, winBefore: 95, winAfter: 95, isSacrifice: (): boolean => true }, "best"],
    [{ isBest: true, winBefore: 20, winAfter: 20, isSacrifice: (): boolean => true }, "best"],
  ])("%o is %s", (input, type) => expect(move(input)).toBe(type));
});

test("win chance and accuracy formulas", () => {
  expect(cpToWin(0)).toBe(50);
  expect(cpToWin(100)).toBeCloseTo(59.1, 1);
  expect(moveAccuracy(0)).toBeCloseTo(100, 3);
  expect(moveAccuracy(100)).toBe(0);
});

test("the shown accuracy is stricter than the average, and perfect play stays 100", () => {
  expect([showAccuracy(0), showAccuracy(100)]).toEqual([0, 100]);
  expect(showAccuracy(87)).toBeCloseTo(72.6, 1);
  expect(averageAccuracy(showAccuracy(87))).toBeCloseTo(87, 6);
});

test("engine output", () => {
  const info = parseInfo("info depth 9 seldepth 12 multipv 2 score mate -3 nodes 1 pv e2e4 e7e5");
  expect(info).toEqual({ index: 1, line: { mate: -3, win: 0, moves: ["e2e4", "e7e5"] } });
  expect(parseInfo("info depth 9 score cp 12 upperbound pv e2e4")).toBeNull();
  expect(parseInfo("info string hello")).toBeNull();
});

test("sacrifices", () => {
  const legal = "rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5";
  expect(sacrificeAccepted(legal, "f3e5")?.san).toBe("Bxd1");
  expect(sacrificeAccepted(legal, "e1g1")).toBeNull();
  // An even trade is not a sacrifice.
  expect(sacrificeAccepted("3qk3/8/8/8/8/8/8/3QK3 w - - 0 1", "d1d8")).toBeNull();
});
