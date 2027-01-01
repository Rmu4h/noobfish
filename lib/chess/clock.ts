import type { Ply } from "./game";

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

export function showClock(seconds: number): string {
  const s = Math.floor(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
}
