import type { ParsedGame, Ply } from "./game";

/** Starting time in seconds, or null for daily games, which have no running clock. */
export function startingTime(control: string): { base: number; increment: number } | null {
  const found = control.match(/^(\d+)(?:\+(\d+(?:\.\d+)?))?$/);
  return found ? { base: Number(found[1]), increment: Number(found[2] ?? 0) } : null;
}

/** Seconds left after each move, from the clock notes in the game file. Null when any is missing. */
export function readClocks(pgn: string, plies: Ply[]): number[] | null {
  const clocks = [...pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(
    (m) => Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]),
  );
  return clocks.length === plies.length ? clocks : null;
}

/** Seconds spent on each move, or null when the game has no complete clock. */
export function moveTimes(control: string, pgn: string, { plies }: ParsedGame): number[] | null {
  const time = startingTime(control);
  const clocks = time && readClocks(pgn, plies);
  // The increment is added to the clock after the move.
  return clocks && clocks.map((left, i) => Math.max(0, (clocks[i - 2] ?? time.base) + time.increment - left));
}

export function showTime(seconds: number): string {
  if (seconds < 59.95) return `${seconds.toFixed(1)}s`;
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
