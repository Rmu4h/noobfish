import Dexie, { type Table } from "dexie";
import type { Analysis } from "./analysis/analyze";
import type { GameRecord } from "./chesscom/api";
import type { GameRef } from "./chesscom/link";

/** Raise when the rules or explanations change, so old reviews are redone. */
const RULES_VERSION = 3;

class Store extends Dexie {
  games!: Table<GameRecord, [string, string]>;
  reviews!: Table<{ kind: string; id: string; version: number; analysis: Analysis }, [string, string]>;
  constructor() {
    super("noobfish");
    this.version(1).stores({ games: "[kind+id]", reviews: "[kind+id]" });
  }
}

let store: Store | null = null;
const db = () => (store ??= new Store());

// The site must work without storage (private windows), so failures only cost a cache hit.
const quiet = async <T>(work: () => Promise<T>): Promise<T | undefined> => {
  try {
    return await work();
  } catch {
    return undefined;
  }
};

export const loadGame = (r: GameRef) => quiet(() => db().games.get([r.kind, r.id]));
export const saveGame = (g: GameRecord) => quiet(() => db().games.put(g));

export async function loadReview(r: GameRef) {
  const saved = await quiet(() => db().reviews.get([r.kind, r.id]));
  return saved?.version === RULES_VERSION ? saved.analysis : undefined;
}
export const saveReview = (r: GameRef, analysis: Analysis) =>
  quiet(() => db().reviews.put({ kind: r.kind, id: r.id, version: RULES_VERSION, analysis }));

const NAME_KEY = "noobfish.username";
export function rememberedName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}
export function rememberName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {}
}

const SOUND_KEY = "noobfish.sound";
export function soundIsOn(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}
export function rememberSound(on: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {}
}
