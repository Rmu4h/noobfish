import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { notate, playLine, type LineStep, type Ply } from "@/lib/chess/game";
import { attackTargets, balance, captureGain, other, VALUE } from "@/lib/chess/material";
import { castlingRights, discovered, hasQueens, passedPawn, pinFrom, pinOn } from "@/lib/chess/motifs";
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

/** Keeps 1 to `max` moves, ending on the last capture, check or promotion so the demo has a point. */
export function trimLine(steps: LineStep[], max = 4): LineStep[] {
  const head = steps.slice(0, max);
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

/** Drops of winning chances up to this size can come from one pawn or one lost move. */
const SMALL_DROP = 20;

type Reason = { text: string; line: LineStep[] };

/** What the first move of `line` achieves by capture or fork. */
function tactic(fen: string, line: LineStep[]) {
  const first = line[0];
  if (!first) return null;
  const chess = new Chess(fen);
  const move = chess.moves({ verbose: true }).find((m) => m.lan === first.uci);
  if (!move) return null;
  return { move, gain: captureGain(chess, move), targets: attackTargets(first.fen, move.to) };
}

/** Says so when a guard of `square` cannot take back because of a pin. `fen` is after the capture. */
function pinnedGuard(fen: string, square: Square, side: Color): string {
  const chess = new Chess(fen);
  if (chess.isCheck() || chess.moves({ verbose: true }).some((m) => m.to === square)) return "";
  const guard = chess.attackers(square, side).find((s) => chess.get(s)!.type !== "k" && pinOn(fen, s)?.to === "k");
  return guard ? ` Your ${NAME[chess.get(guard)!.type]} on ${guard} can’t take back, because it is pinned to your king.` : "";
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
  const fork = t.targets.length > 1 ? list(t.targets.map((p) => p.type)) : null;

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
    const stuck = pinnedGuard(first.fen, square, me);

    if (worthNaming) {
      const now = new Chess(after);
      const mover = before.get(from)!.type;
      if (square === to) return { text: `The ${name} isn’t safe on ${square}. ${say} ${wins}${tail}.${stuck}`, line: show };
      const guarded = before.get(square)?.color === me && before.attackers(square, me).includes(from);
      const stillGuarded = now.attackers(square, me).includes(to);
      if (guarded && !stillGuarded) {
        const guardWins = wins === "wins it" ? `wins the ${name}` : wins;
        return { text: `Your ${NAME[mover]} was guarding ${square}. Once it left, ${say} ${guardWins}${tail}.${stuck}`, line: show };
      }
      const alreadyAttacked = before.get(square)?.color === me && before.attackers(square, other(me)).length > 0;
      return {
        text: alreadyAttacked
          ? `Your ${name} on ${square} was already under attack, and this move doesn’t save it. ${say} ${wins}${tail}.${stuck}`
          : `This leaves your ${name} on ${square} open to capture. ${say} ${wins}${tail}.${stuck}`,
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
  const fork = t.targets.length > 1 ? list(t.targets.map((p) => p.type)) : null;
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

/** Who the sentence is about: the opponent's reply, or the better move the player skipped. */
type View = {
  fen: string;
  line: LineStep[];
  mine: boolean;
  /** Where material is counted from, so that taking back is not a gain. */
  base: string;
};

/** Smaller tactical points of a move, each one confirmed by the engine's line that follows it. */
function idea({ fen, line: steps, mine, base }: View): Reason | null {
  const first = steps[0];
  const t = tactic(fen, steps);
  if (!first || !t) return null;
  const say = notate(first);
  const line = trimLine(steps);
  const side = first.color;
  const whose = mine ? "the" : "your";
  const verb = (now: string, would: string) => (mine ? would : now);
  const taken = (square: Square, within: number) =>
    steps.slice(1, within).some((s) => s.color === side && s.san.includes("x") && s.uci.slice(2, 4) === square);
  const swing = materialSwing(base, steps, side);

  const pin = pinFrom(first.fen, t.move.to);
  const pinned = pin && `${whose} ${NAME[pin.type]} on ${pin.square} to the ${NAME[pin.to]}`;
  if (t.move.captured === "p" && t.gain >= 1 && swing >= 1) {
    const tail = pinned ? ` and pins ${pinned}` : "";
    return {
      text: mine ? `The pawn on ${t.move.to} was there to take. ${say} wins it${tail}.` : `${say} wins a pawn${tail}.`,
      line: steps.slice(0, 1),
    };
  }
  if (pin && (swing >= 1 || taken(pin.square, 6)))
    return { text: `${say} ${verb("pins", "would have pinned")} ${pinned}.`, line };

  const open = discovered(fen, first.fen, t.move.to);
  if (open && open.target.type !== "k" && swing >= 1)
    return {
      text: `${say} ${verb("opens", "would have opened")} an attack from the ${NAME[open.by.type]} on ${open.by.square} against ${whose} ${NAME[open.target.type]} on ${open.target.square}.`,
      line,
    };

  // The pawn must really get there in the engine's line, not just look dangerous.
  const queening = steps.slice(0, 10).find((s) => s.san.includes("="));
  if (queening?.color === side) {
    const file = queening.uci[0];
    return {
      text: mine
        ? `${say} would have helped your ${file}-pawn through to promotion.`
        : `After ${say}, your opponent’s ${file}-pawn gets through to promotion with best play.`,
      line: steps.slice(0, Math.min(steps.indexOf(queening) + 1, 10)),
    };
  }
  const left = t.move.piece === "p" ? passedPawn(first.fen, t.move.to) : null;
  if (left !== null && left > 0 && left <= 2)
    return {
      text: `${say} ${verb("brings", "would have brought")} a passed pawn within ${left === 1 ? "one step" : "two steps"} of promotion.`,
      line: steps.slice(0, 1),
    };

  if (swing >= 1)
    return {
      text: mine ? `${say} would have won about a pawn with best play.` : `After ${say}, best play costs you about a pawn.`,
      line: trimLine(steps, 8),
    };

  // One attacked piece only matters when best play has to move it away at once.
  const target = t.targets[0];
  if (t.targets.length === 1 && target.type !== "k" && !t.move.captured && steps[1]?.uci.startsWith(target.square) && !steps[1].san.includes("x"))
    return {
      text: mine
        ? `${say} would have attacked the ${NAME[target.type]} on ${target.square} and made it move again.`
        : `${say} attacks your ${NAME[target.type]} on ${target.square}, and you have to spend a move on saving it.`,
      line: steps.slice(0, 2),
    };
  return null;
}

/** King safety and trades: facts about the played move itself. */
function quietReason(ply: Ply, afterFen: string, best: LineStep[], reply: LineStep[], winBefore: number, winAfter: number): Reason | null {
  const me = ply.color;
  const before = new Chess(ply.fen);
  const piece = before.get(ply.uci.slice(0, 2) as Square)!.type;
  const to = ply.uci.slice(2, 4);
  const line = trimLine(reply.length ? reply : best);
  const better = best[0] && notate(best[0]);

  const queensGone = hasQueens(ply.fen) && !hasQueens(afterFen) ? afterFen : reply.slice(0, 2).find((s) => hasQueens(ply.fen) && !hasQueens(s.fen))?.fen;
  // Count the trade only once the queen has been taken back.
  const even = materialSwing(ply.fen, [{ san: ply.san, uci: ply.uci, color: me, fen: afterFen }, ...reply], me) >= -1;
  if (queensGone && even && winBefore - winAfter < 40 && balance(reply[1]?.fen ?? queensGone, me) >= balance(ply.fen, me) - 1) {
    if (winAfter < 45) return { text: "This trades queens, and the position that follows is worse for you.", line };
    if (winBefore >= 60 && winAfter - 50 < (winBefore - 50) / 2)
      return { text: "This trades queens and gives away most of your advantage.", line };
  }
  const taken = before.get(to as Square)?.type;
  if (taken && VALUE[taken] >= 3 && reply[0]?.uci.slice(2, 4) === to && better)
    return { text: `The trade on ${to} helps your opponent here. ${better} was stronger.`, line };

  if (!hasQueens(ply.fen)) return null;
  const lost = castlingRights(ply.fen, me) > 0 && castlingRights(afterFen, me) === 0;
  if (piece === "k" && lost && !ply.san.startsWith("O"))
    return { text: `Moving the king means you can no longer castle, with the queens still on the board.${better ? ` ${better} was better.` : ""}`, line };
  if (best[0]?.san.startsWith("O-O"))
    return { text: `${better} would have moved your king away from the center first.`, line: best.slice(0, 1) };

  // A pawn that stood in front of its castled king, when the opponent then gets in with check or next to the king.
  const king = before.findPiece({ type: "k", color: me })[0];
  const file = (s: string) => s.charCodeAt(0);
  const home = me === "w" ? "1" : "8";
  const shield = piece === "p" && king?.[1] === home && "abcgh".includes(king[0]) && Math.abs(file(ply.uci) - file(king)) <= 1;
  if (shield && ply.uci[1] === (me === "w" ? "2" : "7")) {
    const entry = reply.slice(0, 5).find(
      (s) => s.color !== me && (s.san.includes("+") || (Math.abs(file(s.uci[2]) - file(king)) <= 1 && Math.abs(Number(s.uci[3]) - Number(home)) <= 2 && !/^[a-h]/.test(s.san))),
    );
    if (entry) return { text: `The ${ply.uci[0]}-pawn was covering your king. Now ${notate(entry)} comes in best play.`, line: reply.slice(0, reply.indexOf(entry) + 1) };
  }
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
  const base = o.ply.fen;
  const threat = () => idea({ fen: o.afterFen, line: reply, mine: false, base });
  const skipped = () => idea({ fen: base, line: best, mine: true, base });
  const quiet = () => quietReason(o.ply, o.afterFen, best, reply, o.winBefore, o.winAfter);
  const reason = o.type === "missed" || mateGotAway ? (chance() ?? punished()) : (punished() ?? chance());
  if (reason) return { why: reason.text, line: reason.line };

  const from = Math.round(o.winBefore);
  const to = Math.round(o.winAfter);
  const minor = o.type === "missed" ? (skipped() ?? threat() ?? quiet()) : (threat() ?? skipped() ?? quiet());
  if (minor) {
    // A pawn or a lost move alone does not explain a big drop, so say how big it was.
    const size = o.winBefore - o.winAfter < SMALL_DROP ? "" : ` Your winning chances fall from ${from}% to ${to}%.`;
    return { why: minor.text + size, line: minor.line };
  }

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
