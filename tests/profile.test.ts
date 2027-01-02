import { expect, test } from "vitest";
import type { Analysis } from "@/lib/analysis/analyze";
import { clockUse, estimateRating, gradeOf, skills } from "@/lib/analysis/profile";
import { showAccuracy, type MoveType } from "@/lib/analysis/rules";
import { moveTimes, readClocks, showTime, startingTime } from "@/lib/chess/clock";
import { parsePgn } from "@/lib/chess/game";

const PGN = "1. e4 {[%clk 0:03:00]} 1... e5 {[%clk 0:02:59.1]} 2. Nf3 {[%clk 0:02:50]} 2... Nc6 {[%clk 0:02:40]} 3. Bb5 {[%clk 0:00:15]} 3... a6 {[%clk 0:02:30]} 4. Bxc6 {[%clk 0:00:09.9]} 4... dxc6 {[%clk 0:02:20]} *";
const { plies } = parsePgn(PGN);
const fake = (rows: [MoveType, number][]): Analysis => ({
  wins: [], moments: [], mistakes: [], done: true,
  moves: rows.map(([type, accuracy]) => ({ type, accuracy, best: null })),
});
const analysis = fake([["best", 100], ["best", 100], ["good", 90], ["best", 100], ["mistake", 50], ["best", 100], ["blunder", 20], ["best", 100]]);

test("reads clocks and time controls", () => {
  expect(readClocks(PGN, plies)).toEqual([180, 179.1, 170, 160, 15, 150, 9.9, 140]);
  expect(readClocks("1. e4 e5 *", parsePgn("1. e4 e5 *").plies)).toBeNull();
  expect(startingTime("180+2")).toEqual({ base: 180, increment: 2 });
  expect(startingTime("600")).toEqual({ base: 600, increment: 0 });
  expect(startingTime("1/86400")).toBeNull();
  expect([showTime(3.14), showTime(9.97), showTime(59.6), showTime(150)]).toEqual(["3.1s", "10.0s", "59.6s", "2:30"]);
});

test("tells how long each move took", () => {
  const game = parsePgn(PGN);
  const times = moveTimes("180+2", PGN, game)!.map((t) => Number(t.toFixed(1)));
  expect(times).toEqual([2, 2.9, 12, 21.1, 157, 12, 7.1, 12]);
  expect(moveTimes("1/86400", PGN, game)).toBeNull();
  expect(moveTimes("180", "1. e4 e5 *", parsePgn("1. e4 e5 *"))).toBeNull();
});

test("averages each skill and stays silent without enough moves", () => {
  const white = skills(analysis, plies, "w");
  expect(white.opening).toBeCloseTo(showAccuracy(65), 6);
  expect(white).toMatchObject({ tactics: null, strategy: null, endgame: null });
});

test("counts serious errors made in time trouble", () => {
  const o = { analysis, plies, clocks: readClocks(PGN, plies)!, base: 180, increment: 2, lostOnTime: false };
  expect(clockUse({ ...o, color: "w" })).toEqual({ perMove: (180 + 8 - 9.9) / 4, rushed: 2, grade: "shaky" });
  expect(clockUse({ ...o, color: "b" })).toEqual({ perMove: 12, rushed: 0, grade: "great" });
  expect(clockUse({ ...o, color: "w", lostOnTime: true })).toMatchObject({ grade: "weak" });
});

test("better play never lowers the estimated rating or the grade", () => {
  const ratings = [50, 60, 70, 80, 90, 100].map((a) => estimateRating(a, 40, 1300)!);
  expect([...ratings].sort((a, b) => a - b)).toEqual(ratings);
  for (const r of ratings) expect(r % 50).toBe(0);
  expect(estimateRating(90, 5, 1300)).toBeNull();
  const order = ["weak", "shaky", "good", "great"];
  for (const skill of ["opening", "tactics", "strategy", "endgame"] as const) {
    const grades = [0, 60, 75, 85, 90, 95, 100].map((a) => order.indexOf(gradeOf(skill, a)));
    expect([...grades].sort()).toEqual(grades);
    expect(grades[0]).toBe(0);
    expect(grades.at(-1)).toBe(3);
  }
});
