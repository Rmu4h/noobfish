import { expect, test } from "vitest";
import { parsePgn } from "@/lib/chess/game";
import { playback, readPieces, soundOf, track, type Tracked } from "@/lib/chess/motion";
import { SAMPLE_PGN } from "./helpers";

const at = (t: Tracked, square: string) => t.pieces.find((p) => p.square === square)!;

test("every move of a game slides the pieces that moved and no others", () => {
  const { fens, plies } = parsePgn(SAMPLE_PGN);
  let t = track(null, fens[0]);
  plies.forEach((ply, i) => {
    const mover = at(t, ply.uci.slice(0, 2));
    const next = track(t, fens[i + 1]);
    expect(at(next, ply.uci.slice(2, 4)).id).toBe(mover.id);
    expect(next.pieces.filter((p) => p.moved)).toHaveLength(ply.san.startsWith("O-O") ? 2 : 1);
    expect(next.taken).toHaveLength(ply.san.includes("x") ? 1 : 0);
    t = next;
  });
  expect(t.pieces.map(({ name, square }) => name + square).sort()).toEqual(
    readPieces(fens.at(-1)!).map(({ name, square }) => name + square).sort(),
  );
});

test("a pawn keeps its identity when it promotes", () => {
  const before = track(null, "7k/P7/8/8/8/8/8/7K w - - 0 1");
  const after = track(before, "Q6k/8/8/8/8/8/8/7K b - - 0 1");
  expect(at(after, "a8")).toMatchObject({ id: at(before, "a7").id, name: "wQ", moved: true });
  expect(after.taken).toEqual([]);
  expect(at(track(after, before.fen), "a7").id).toBe(at(before, "a7").id);
});

test("plays up to two moves one by one and jumps further at once", () => {
  const order = ["a", "b", "c", "d"];
  expect(playback(order, "a", "b")).toEqual(["b"]);
  expect(playback(order, "a", "c")).toEqual(["b", "c"]);
  expect(playback(order, "c", "a")).toEqual(["b", "a"]);
  expect(playback(order, "a", "d")).toEqual(["d"]);
  expect(playback(order, "x", "d")).toEqual(["d"]);
});

test("the sound fits the move, and steps back sound plain", () => {
  const { fens, plies } = parsePgn(SAMPLE_PGN);
  let t = track(null, fens[0]);
  plies.forEach(({ san }, i) => {
    const next = track(t, fens[i + 1]);
    const expected = /[+#]/.test(san) ? "check" : san.includes("x") ? "capture" : san.startsWith("O-O") ? "castle" : "move";
    expect(soundOf(fens, fens[i], next), san).toBe(expected);
    expect(soundOf(fens, fens[i + 1], track(next, fens[i])), `back from ${san}`).toBe("move");
    t = next;
  });
  expect(soundOf(fens, fens[0], track(null, fens.at(-1)!))).toBe("move");
  // A better line starts by taking the move back, here to a position in check.
  const i = plies.findIndex(({ san }) => san === "Kh8");
  expect(soundOf([fens[i + 1], fens[i]], fens[i + 1], track(track(null, fens[i + 1]), fens[i]))).toBe("move");
});
