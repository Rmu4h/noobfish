import { expect, test } from "vitest";
import { explainMistake } from "@/lib/analysis/explain";
import { playLine } from "@/lib/chess/game";
import { discovered, passedPawn, pinFrom, pinOn } from "@/lib/chess/motifs";

/** Explains `played` from fixed engine lines, all written as UCI moves. */
function explain(o: { fen: string; played: string; best: string; reply: string; from?: number; to?: number; type?: "missed" }) {
  const [step] = playLine(o.fen, [o.played]);
  const line = (moves: string) => ({ win: 50, mate: null, moves: moves.split(" ") });
  return explainMistake({
    type: o.type ?? "blunder",
    ply: { san: step.san, uci: o.played, color: step.color, fen: o.fen },
    afterFen: step.fen,
    best: line(o.best),
    reply: line(o.reply),
    winBefore: o.from ?? 55,
    winAfter: o.to ?? 45,
  });
}

const PIN = "rn1qk1nr/pbpp1pbp/1p6/4p1p1/4P3/2NP1P1N/PPP1Q1PP/R1B1KB1R b KQkq - 3 6";

test("names a lost pawn together with the pin it creates", () => {
  const e = explain({ fen: PIN, played: "g8e7", best: "h7h6 h3g1", reply: "c1g5 f7f6 g5d2 e8g8" });
  expect(e.why).toBe("Bxg5 wins a pawn and pins your knight on e7 to the queen.");
});

test("a pawn alone does not hide how big the drop was", () => {
  const o = { fen: "rnbqkb1r/ppp1pppp/3p1n2/8/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", played: "f1c4", best: "b1c3 c7c5", reply: "f6e4 e1g1 b8c6" };
  expect(explain(o).why).toBe("…Nxe4 wins a pawn.");
  expect(explain({ ...o, from: 60, to: 30 }).why).toBe("…Nxe4 wins a pawn. Your winning chances fall from 60% to 30%.");
});

test("taking back is not called winning a pawn", () => {
  const fen = "rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3";
  const e = explain({ fen, played: "e4d5", best: "b1c3 g8f6", reply: "e6d5 g1f3 g8f6" });
  expect(e.why).not.toContain("wins");
});

test("names an attack that costs a move", () => {
  const fen = "r1bqk1nr/pp1p1pbp/2n1p1p1/8/2BPP3/5N2/PP3PPP/RNBQK2R w KQkq - 0 7";
  const e = explain({ fen, played: "e1g1", best: "b1c3 g8e7", reply: "d7d5 c4d3 g8e7" });
  expect(e.why).toBe("…d5 attacks your bishop on c4, and you have to spend a move on saving it.");
});

test("names lost castling", () => {
  const fen = "r3k1nr/1pp1qppp/p1n1p3/2Pp1b2/3P4/2N1PNP1/PP3PP1/R2QKB1R b KQkq - 2 9";
  const e = explain({ fen, played: "e8d7", best: "g8f6 d1b3", reply: "d1a4 g8f6" });
  expect(e.why).toBe("Moving the king means you can no longer castle, with the queens still on the board. …Nf6 was better.");
});

test("falls back to the numbers when nothing was verified", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2";
  const e = explain({ fen, played: "d8f6", best: "b8c6 d2d4", reply: "b1c3 f6b6" });
  expect(e.why).toBe("After Nc3, your winning chances fall from 55% to 45%. …Nc6 would have held on to them.");
});

test("finds pins, opened lines and passed pawns", () => {
  const pinned = "4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1";
  expect(pinOn(pinned, "c6")).toEqual({ by: { type: "b", square: "b5" }, to: "k" });
  expect(pinFrom(pinned, "b5")).toEqual({ type: "n", square: "c6", to: "k" });
  expect(pinOn("4k3/3p4/2n5/1B6/8/8/8/4K3 b - - 0 1", "c6")).toBeNull();
  // A bishop that can simply be taken pins nothing.
  expect(pinFrom("4k3/8/p1n5/1B6/8/8/8/4K3 b - - 0 1", "b5")).toBeNull();

  const before = "3qk3/8/8/8/3N4/8/8/3RK3 w - - 0 1";
  const [step] = playLine(before, ["d4f5"]);
  expect(discovered(before, step.fen, "f5")).toMatchObject({ by: { type: "r", square: "d1" }, target: { type: "q", square: "d8" } });

  expect(passedPawn("4k3/8/P7/8/8/8/1p6/4K3 w - - 0 1", "a6")).toBe(2);
  expect(passedPawn("4k3/1p6/P7/8/8/8/8/4K3 w - - 0 1", "a6")).toBeNull();
});
