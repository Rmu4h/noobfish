import { isUsername, parseGameLink, type GameRef } from "./link";

/** Official Published-Data API. Read from the visitor's browser, one request at a time. */
const API = "https://api.chess.com/pub";
/** How far back a link is searched, in months that have games. */
const MAX_MONTHS = 24;

export type Player = { name: string; rating: number; result: string };
export type GameRecord = GameRef & {
  pgn: string;
  white: Player;
  black: Player;
  endTime: number;
  timeControl: string;
  rules: string;
};

export type ApiProblem = "no-player" | "no-game" | "too-new" | "busy" | "offline";
export class ApiError extends Error {
  constructor(public problem: ApiProblem) {
    super(problem);
  }
}

type RawPlayer = { username: string; rating: number; result: string };
type RawGame = {
  url: string;
  pgn?: string;
  end_time: number;
  time_control: string;
  rules: string;
  white: RawPlayer;
  black: RawPlayer;
};

async function get<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError("offline");
  }
  if (res.status === 404 || res.status === 410) throw new ApiError("no-player");
  if (!res.ok) throw new ApiError("busy");
  return res.json();
}

const player = (p: RawPlayer): Player => ({ name: p.username, rating: p.rating, result: p.result });

export function toRecord(g: RawGame): GameRecord | null {
  const ref = parseGameLink(g.url);
  if (!ref || !g.pgn) return null;
  return {
    ...ref,
    pgn: g.pgn,
    white: player(g.white),
    black: player(g.black),
    endTime: g.end_time,
    timeControl: g.time_control,
    rules: g.rules,
  };
}

/** Month addresses, newest first. */
export async function listMonths(username: string, signal?: AbortSignal): Promise<string[]> {
  const url = `${API}/player/${encodeURIComponent(username.toLowerCase())}/games/archives`;
  const { archives } = await get<{ archives: string[] }>(url, signal);
  return [...archives].reverse();
}

/** Games of one month, newest first. */
export async function loadMonth(url: string, signal?: AbortSignal): Promise<GameRecord[]> {
  const { games } = await get<{ games: RawGame[] }>(url, signal);
  return games
    .map(toRecord)
    .filter((g): g is GameRecord => g !== null)
    .sort((a, b) => b.endTime - a.endTime);
}

const compareIds = (a: string, b: string) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);

export type Players = { white: string; black: string; month: string | null };

/** Asks our server who played a game. Null means unknown, and then the visitor has to tell us. */
export async function whoPlayed(ref: GameRef): Promise<Players | null> {
  try {
    const res = await fetch(`/api/game/${ref.kind}/${ref.id}`);
    if (!res.ok) return null;
    const p: Players = await res.json();
    return isUsername(p.white) && isUsername(p.black) ? p : null;
  } catch {
    return null;
  }
}

/**
 * Finds a game by id in a player's archives, starting with the newest month.
 * `month` ("2026/12"), when known, is looked at first and may be older than the search limit.
 */
export async function findGame(ref: GameRef, username: string, month?: string | null): Promise<GameRecord> {
  const all = await listMonths(username);
  const known = month && all.find((url) => url.endsWith(`/${month}`));
  if (known) {
    const hit = (await loadMonth(known)).find((g) => g.id === ref.id && g.kind === ref.kind);
    if (hit) return hit;
  }
  const months = all.slice(0, MAX_MONTHS);
  for (const [i, url] of months.entries()) {
    const games = await loadMonth(url);
    const hit = games.find((g) => g.id === ref.id && g.kind === ref.kind);
    if (hit) return hit;
    // Live ids grow over time, so a month that is entirely older ends the search.
    const live = games.filter((g) => g.kind === "live");
    if (ref.kind === "live" && live.length && live.every((g) => compareIds(g.id, ref.id) < 0))
      throw new ApiError(i === 0 ? "too-new" : "no-game");
  }
  throw new ApiError("no-game");
}

export type Outcome = "Won" | "Lost" | "Draw";
const DRAWS = new Set(["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"]);
export const outcomeOf = (p: Player): Outcome => (p.result === "win" ? "Won" : DRAWS.has(p.result) ? "Draw" : "Lost");

export const sideOf = (g: GameRecord, username: string | null) =>
  username && g.black.name.toLowerCase() === username.toLowerCase() ? "b" : "w";

export function describeTime(control: string): string {
  const daily = control.match(/^1\/(\d+)$/);
  if (daily) {
    const days = Number(daily[1]) / 86400;
    return `${days} ${days === 1 ? "day" : "days"} per move`;
  }
  const [base, increment] = control.split("+").map(Number);
  if (!Number.isFinite(base)) return control;
  const minutes = base >= 60 ? `${+(base / 60).toFixed(1)}` : `${base} sec`;
  if (increment) return `${minutes} + ${increment}`;
  return base >= 60 ? `${minutes} min` : minutes;
}

export function countMoves(pgn: string): number {
  const body = pgn.replace(/\[[^\]]*\]/g, "").replace(/\{[^}]*\}/g, "");
  return Math.max(0, ...[...body.matchAll(/(\d+)\.(?=\s|\.|[A-Za-z])/g)].map((m) => Number(m[1])));
}
