/** All tunable thresholds, in percentage points of winning chance. */
export const RULES = {
  blunder: 15,
  mistake: 7.5,
  missedGift: 15,
  brilliantSlack: 2,
  brilliantMaxWinBefore: 90,
  brilliantMinWinAfter: 52,
  alternative: 5,
};

export type MoveType = "brilliant" | "best" | "good" | "mistake" | "missed" | "blunder";
/** What a move can be marked as. "book" is added on top of a good move, see markOf. */
export type Mark = MoveType | "book";
export type KeyType = Extract<MoveType, "brilliant" | "missed" | "blunder">;

export const MOVE_TYPES: MoveType[] = ["brilliant", "best", "good", "mistake", "missed", "blunder"];
export const isKeyType = (t: MoveType): t is KeyType => t === "brilliant" || t === "missed" || t === "blunder";

/** Lichess formula: centipawns to winning chance. */
export const cpToWin = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);

export const moveAccuracy = (drop: number) =>
  Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * drop) - 3.1669));

export function classify(m: {
  /** Mover's winning chance before the opponent's previous move; null on the first move. */
  winEarlier: number | null;
  winBefore: number;
  winAfter: number;
  isBest: boolean;
  isSacrifice: () => boolean;
}): MoveType {
  const drop = m.isBest ? 0 : Math.max(0, m.winBefore - m.winAfter);
  if (
    drop <= RULES.brilliantSlack &&
    m.winBefore < RULES.brilliantMaxWinBefore &&
    m.winAfter >= RULES.brilliantMinWinAfter &&
    m.isSacrifice()
  )
    return "brilliant";
  if (m.isBest) return "best";
  if (drop >= RULES.blunder) {
    const gift = m.winEarlier === null ? 0 : m.winBefore - m.winEarlier;
    return gift >= RULES.missedGift ? "missed" : "blunder";
  }
  return drop >= RULES.mistake ? "mistake" : "good";
}

/** The mark of a move. The last book move keeps its own type when it was an error or a brilliant find. */
export const markOf = (type: MoveType, lastBook: boolean): Mark => (lastBook && (type === "best" || type === "good") ? "book" : type);
