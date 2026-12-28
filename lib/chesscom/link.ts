export type GameKind = "live" | "daily";
export type GameRef = { kind: GameKind; id: string };

/** Reads a game reference from a Chess.com or NoobFish address, or from a bare id. */
export function parseGameLink(text: string): GameRef | null {
  const value = text.trim();
  if (/^\d{6,}$/.test(value)) return { kind: "live", id: value };
  const m =
    value.match(/\/(?:analysis\/)?game\/(live|daily)\/(\d+)/i) ??
    value.match(/\/(live|daily)\/game\/(\d+)/i);
  if (m) return { kind: m[1].toLowerCase() as GameKind, id: m[2] };
  const plain = value.match(/\/game\/(\d+)/);
  return plain ? { kind: "live", id: plain[1] } : null;
}

export const gamePath = (ref: GameRef, username?: string) =>
  `/game/${ref.kind}/${ref.id}${username ? `?u=${encodeURIComponent(username)}` : ""}`;

export const isUsername = (s: string) => /^[A-Za-z0-9_-]{2,50}$/.test(s);
