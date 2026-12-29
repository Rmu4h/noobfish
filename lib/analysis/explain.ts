import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { notate, playLine, type LineStep, type Ply } from "@/lib/chess/game";
import { balance, captureGain, forkTargets, other, VALUE } from "@/lib/chess/material";
import type { EngineLine } from "./engine";
import type { KeyType } from "./rules";

const NAME: Record<PieceSymbol, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };

export type Explanation = { why: string; line: LineStep[] };

const worth = (points: number) =>
  points >= 8 ? "a queen" : points >= 5 ? "a rook" : points >= 3 ? "a piece" : "two pawns";

function list(pieces: PieceSymbol[]) {
  const names = pieces.map((p) => NAME[p]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

const isLoud = (s: LineStep) => /[x+#=]/.test(s.san);

/** Keeps 1 to 4 moves, ending on the last capture, check or promotion so the demo has a point. */
export function trimLine(steps: LineStep[]): LineStep[] {
  const head = steps.slice(0, 4);
  let end = head.length;
  while (end > 1 && !isLoud(head[end - 1])) end--;
  return head.slice(0, end);
}

/** Material the side `color` gains along a line, read at the last quiet point within 8 moves. */
function materialSwing(startFen: string, steps: LineStep[], color: Color) {
  const start = balance(startFen, color);
  let swing = 0;
  steps.slice(0, 8).forEach((s, i) => {
    const next = steps[i + 1];
    if (next && !next.san.includes("x")) swing = balance(s.fen, color) - start;
  });
  return swing;
}

type Reason = { text: string; line: LineStep[] };

/** What the first move of `line` achieves by capture or fork. */
function tactic(fen: string, line: LineStep[]) {
  const first = line[0];
  if (!first) return null;
  const chess = new Chess(fen);
  const move = chess.moves({ verbose: true }).find((m) => m.lan === first.uci);
  if (!move) return null;
  return { move, gain: captureGain(chess, move), targets: forkTargets(first.fen, move.to) };
}

/** Why the opponent's reply hurts. */
function punishment(ply: Ply, after: string, reply: LineStep[], mate: number | null): Reason | null {
  const first = reply[0];
  if (!first) return null;
  const say = notate(first);
  const line = trimLine(reply);
  if (mate !== null && mate > 0) {
    return {
      text:
        mate === 1
          ? `This allows checkmate in one: ${say}.`
          : `Your opponent can now force checkmate in ${mate}, starting with ${say}.`,
      line,
    };
  }
  const t = tactic(after, reply);
  if (!t) return null;
  const me = ply.color;
  const fork = t.targets.length > 1 ? list(t.targets) : null;

  if (t.move.captured && t.gain > 0) {
    const square = t.move.to;
    const name = NAME[t.move.captured];
    const cleanWin = t.gain >= VALUE[t.move.captured];
    const wins = cleanWin ? (t.move.captured === "p" ? "wins a pawn" : "wins it") : "wins material";
    const tail = fork ? ` and attacks your ${fork} at once` : "";
    const from = ply.uci.slice(0, 2) as Square;
    const to = ply.uci.slice(2, 4) as Square;
    // A lone pawn does not explain a big drop, so only name it when there is more to say.
    // Taking back after a trade is not a loss, so count what the played move took.
    const before = new Chess(ply.fen);
    const traded = before.get(ply.uci.slice(2, 4) as Square);
    const worthNaming = t.gain - (traded ? VALUE[traded.type] : 0) >= 2 || fork;
    // A plain capture speaks for itself; a fork needs its follow-up.
    const show = fork ? line : reply.slice(0, 1);

    if (worthNaming) {
      const now = new Chess(after);
      const mover = before.get(from)!.type;
      if (square === to) return { text: `The ${name} isn’t safe on ${square}. ${say} ${wins}${tail}.`, line: show };
      const guarded = before.get(square)?.color === me && before.attackers(square, me).includes(from);
      const stillGuarded = now.attackers(square, me).includes(to);
      if (guarded && !stillGuarded) {
        const guardWins = wins === "wins it" ? `wins the ${name}` : wins;
        return { text: `Your ${NAME[mover]} was guarding ${square}. Once it left, ${say} ${guardWins}${tail}.`, line: show };
      }
      const alreadyAttacked = before.get(square)?.color === me && before.attackers(square, other(me)).length > 0;
      return {
        text: alreadyAttacked
          ? `Your ${name} on ${square} was already under attack, and this move doesn’t save it. ${say} ${wins}${tail}.`
          : `This leaves your ${name} on ${square} open to capture. ${say} ${wins}${tail}.`,
        line: show,
      };
    }
  }
  if (fork && !t.move.captured) return { text: `${say} attacks your ${fork} at once.`, line };

  const lost = -materialSwing(ply.fen, [{ san: ply.san, uci: ply.uci, color: me, fen: after }, ...reply], me);
  if (lost >= 2) return { text: `After ${say}, best play costs you about ${worth(lost)}.`, line };
  return null;
}

/** What the best move would have achieved. */
function opportunity(ply: Ply, best: LineStep[], mate: number | null): Reason | null {
  const first = best[0];
  if (!first) return null;
  const say = notate(first);
  const line = trimLine(best);
  if (mate !== null && mate > 0) {
    return {
      text: mate === 1 ? `You had checkmate in one: ${say}.` : `You had a forced checkmate in ${mate}, starting with ${say}.`,
      line,
    };
  }
  const t = tactic(ply.fen, best);
  if (!t) return null;
  const fork = t.targets.length > 1 ? list(t.targets) : null;
  if (t.move.captured && t.gain >= 2) {
    const name = NAME[t.move.captured];
    const wins = t.gain >= VALUE[t.move.captured] ? "wins it" : "wins material";
    return {
      text: `Your opponent’s ${name} on ${t.move.to} was there to take. ${say} ${wins}${fork ? ` and attacks the ${fork} at once` : ""}.`,
      line: fork ? line : best.slice(0, 1),
    };
  }
  if (fork) return { text: `${say} would have attacked the ${fork} at once.`, line };
  const won = materialSwing(ply.fen, best, ply.color);
  if (won >= 2) return { text: `${say} would have won about ${worth(won)} with best play.`, line };
  return null;
}

export function explainMistake(o: {
  type: Exclude<KeyType, "brilliant">;
  ply: Ply;
  afterFen: string;
  best: EngineLine;
  reply: EngineLine | null;
  winBefore: number;
  winAfter: number;
}): Explanation {
  const best = playLine(o.ply.fen, o.best.moves);
  const reply = o.reply ? playLine(o.afterFen, o.reply.moves) : [];
  const punished = () => punishment(o.ply, o.afterFen, reply, o.reply?.mate ?? null);
  const chance = () => opportunity(o.ply, best, o.best.mate);
  // A short mate that got away matters more than what the opponent can do next.
  const mateGotAway = (o.best.mate ?? 0) > 0 && o.best.mate! <= 3 && !((o.reply?.mate ?? 0) > 0);
  const reason = o.type === "missed" || mateGotAway ? (chance() ?? punished()) : (punished() ?? chance());
  if (reason) return { why: reason.text, line: reason.line };

  const from = Math.round(o.winBefore);
  const to = Math.round(o.winAfter);
  const line = trimLine(reply.length ? reply : best);
  const after = reply[0] ? `After ${notate(reply[0])}, your` : "Your";
  return {
    why: `${after} winning chances fall from ${from}% to ${to}%. ${best[0] ? `${notate(best[0])} would have held on to them.` : ""}`.trim(),
    line,
  };
}

/** `accept` takes the sacrifice; `follow` is the engine line after it, from the player's point of view. */
export function explainBrilliant(ply: Ply, accept: LineStep, follow: EngineLine | null): Explanation {
  const board = new Chess(ply.fen);
  board.move(ply.uci);
  const taken = NAME[board.get(accept.uci.slice(2, 4) as Square)!.type];
  const next = follow ? playLine(accept.fen, follow.moves) : [];
  const intro = `You let your ${taken} be taken.`;
  const line = trimLine([accept, ...next]);
  if (follow?.mate && follow.mate > 0 && next[0]) {
    return {
      why:
        follow.mate === 1
          ? `${intro} If ${notate(accept)}, ${notate(next[0])} is checkmate.`
          : `${intro} If ${notate(accept)}, you force checkmate in ${follow.mate}, starting with ${notate(next[0])}.`,
      line,
    };
  }
  const swing = materialSwing(ply.fen, [{ ...accept, san: ply.san }, accept, ...next], ply.color);
  if (next[0] && swing >= 1) {
    return { why: `${intro} If ${notate(accept)}, you win back more, starting with ${notate(next[0])}.`, line };
  }
  const chances = follow ? ` If ${notate(accept)}, your winning chances are still ${Math.round(follow.win)}%.` : "";
  return { why: intro + chances, line };
}
