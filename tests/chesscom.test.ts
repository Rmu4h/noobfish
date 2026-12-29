import { afterEach, describe, expect, test, vi } from "vitest";
import { countMoves, describeTime, findGame, outcomeOf, sideOf, toRecord, whoPlayed } from "@/lib/chesscom/api";
import { gamePath, parseGameLink } from "@/lib/chesscom/link";
import worker from "@/worker";

describe("parseGameLink", () => {
  test.each([
    ["https://www.chess.com/game/live/123456789", "live", "123456789"],
    ["chess.com/game/live/123456789?username=x", "live", "123456789"],
    ["https://www.chess.com/live/game/123456789", "live", "123456789"],
    ["https://www.chess.com/game/daily/55512345", "daily", "55512345"],
    ["https://www.chess.com/analysis/game/live/123456789/review", "live", "123456789"],
    ["https://www.chess.com/game/123456789", "live", "123456789"],
    ["noobfish.com/game/live/123456789", "live", "123456789"],
    [" 123456789 ", "live", "123456789"],
  ])("%s", (text, kind, id) => expect(parseGameLink(text)).toEqual({ kind, id }));
  test.each(["", "hello", "https://www.chess.com/play/online", "/game/live/"])("rejects %j", (t) =>
    expect(parseGameLink(t)).toBeNull(),
  );
  test("round trip", () => expect(gamePath({ kind: "live", id: "1234567" }, "a-b")).toBe("/game/live/1234567?u=a-b"));
});

const raw = (id: number, end = id) => ({
  url: `https://www.chess.com/game/live/${id}`,
  pgn: "1. e4 e5 1-0",
  end_time: end,
  time_control: "600",
  rules: "chess",
  white: { username: "Anna", rating: 1000, result: "win" },
  black: { username: "Ben", rating: 1001, result: "resigned" },
});

afterEach(() => vi.unstubAllGlobals());
function serve(pages: Record<string, unknown>) {
  const seen: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    seen.push(url);
    return url in pages ? Response.json(pages[url]) : new Response("{}", { status: 404 });
  });
  return seen;
}
const base = "https://api.chess.com/pub/player/anna/games";
const months = { [`${base}/archives`]: { archives: [`${base}/2026/10`, `${base}/2026/11`, `${base}/2026/12`] } };

describe("findGame", () => {
  const ref = (id: number) => ({ kind: "live" as const, id: String(id) });
  const pages = {
    ...months,
    [`${base}/2026/12`]: { games: [raw(3000001)] },
    [`${base}/2026/11`]: { games: [raw(2000001), raw(2000002)] },
    [`${base}/2026/10`]: { games: [raw(1000001)] },
  };
  test("searches from the newest month and stops at the match", async () => {
    const seen = serve(pages);
    expect((await findGame(ref(2000001), "Anna")).id).toBe("2000001");
    expect(seen).toHaveLength(3);
  });
  test("a known month is read first", async () => {
    const seen = serve(pages);
    expect((await findGame(ref(1000001), "anna", "2026/10")).id).toBe("1000001");
    expect(seen).toHaveLength(2);
  });
  test("a wrong month falls back to the search", async () => {
    serve(pages);
    expect((await findGame(ref(2000001), "anna", "2026/10")).id).toBe("2000001");
  });
  test("a game newer than everything published", async () => {
    serve(pages);
    await expect(findGame(ref(3000009), "anna")).rejects.toMatchObject({ problem: "too-new" });
  });
  test("a game that is not theirs stops early", async () => {
    const seen = serve(pages);
    await expect(findGame(ref(2500000), "anna")).rejects.toMatchObject({ problem: "no-game" });
    expect(seen).toHaveLength(3);
  });
  test("unknown player, busy and offline", async () => {
    serve({});
    await expect(findGame(ref(1000001), "nobody")).rejects.toMatchObject({ problem: "no-player" });
    vi.stubGlobal("fetch", async () => new Response("", { status: 429 }));
    await expect(findGame(ref(1000001), "anna")).rejects.toMatchObject({ problem: "busy" });
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(findGame(ref(1000001), "anna")).rejects.toMatchObject({ problem: "offline" });
  });
});

describe("who played", () => {
  const link = { kind: "live" as const, id: "123456789" };
  const lookup = "https://www.chess.com/callback/live/game/123456789";
  const ask = (path = "/api/game/live/123456789", init?: RequestInit) => worker.fetch(new Request(`https://noobfish.com${path}`, init));

  test("the server returns only names and month", async () => {
    const seen = serve({ [lookup]: { game: { pgnHeaders: { White: "Anna", Black: "Ben", Date: "2026.11.30", EndDate: "2026.12.01" } } } });
    expect(await (await ask()).json()).toEqual({ white: "Anna", black: "Ben", month: "2026/12" });
    expect(seen).toEqual([lookup]);
  });
  test("a refusal, a changed answer and a dead connection are reported once", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", async () => (calls++, new Response("", { status: 403, headers: { "cf-mitigated": "challenge" } })));
    const refused = await ask();
    expect([refused.status, await refused.json(), calls]).toEqual([502, { error: "refused", status: 403, check: "challenge" }, 1]);
    vi.stubGlobal("fetch", async () => new Response("<html>"));
    expect((await ask()).status).toBe(502);
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError()));
    expect((await ask()).status).toBe(502);
  });
  test("other addresses never reach Chess.com", async () => {
    const seen = serve({});
    for (const path of ["/api/", "/api/game/live/12a4567", "/api/game/other/123456789", "/api/game/live/123456789/x"])
      expect((await ask(path)).status).toBe(404);
    expect((await ask(undefined, { method: "POST" })).status).toBe(405);
    expect(seen).toEqual([]);
  });
  test("the page treats any failure as unknown", async () => {
    serve({ "/api/game/live/123456789": { white: "Anna", black: "Ben", month: null } });
    expect(await whoPlayed(link)).toMatchObject({ white: "Anna" });
    serve({});
    expect(await whoPlayed(link)).toBeNull();
    serve({ "/api/game/live/123456789": { white: "../x", black: "Ben" } });
    expect(await whoPlayed(link)).toBeNull();
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError()));
    expect(await whoPlayed(link)).toBeNull();
  });
});

test("game details", () => {
  const g = toRecord(raw(1000001))!;
  expect([outcomeOf(g.white), outcomeOf(g.black), sideOf(g, "ben"), sideOf(g, null)]).toEqual(["Won", "Lost", "b", "w"]);
  expect(["600", "180+2", "30", "1/86400", "1/259200"].map(describeTime)).toEqual([
    "10 min", "3 + 2", "30 sec", "1 day per move", "3 days per move",
  ]);
  expect(countMoves('[Date "2026.12.01"]\n\n1. e4 {[%clk 0:09:58.1]} 1... e5 {[%clk 0:09:57]} 2. Nf3 1-0')).toBe(2);
});
