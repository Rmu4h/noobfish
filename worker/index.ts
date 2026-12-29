/**
 * The only server code: tells who played a game, so visitors need nothing but its link.
 * Chess.com's official API has no lookup by game id. This address of theirs is undocumented and can
 * change or refuse at any time, so the site must keep working without it. The game itself still comes
 * from the official API.
 */
const LOOKUP = "https://www.chess.com/callback";
const TIMEOUT_MS = 5000;

const reply = (status: number, body: object, cache = "no-store") =>
  Response.json(body, { status, headers: { "Cache-Control": cache, "X-Robots-Tag": "noindex" } });

async function whoPlayed(kind: string, id: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${LOOKUP}/${kind}/game/${id}`, {
      headers: { Accept: "application/json", "User-Agent": "NoobFish (+https://noobfish.com)" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return reply(502, { error: "unreachable" });
  }
  // A bot check or a refusal is an answer: never retry it or work around it.
  if (res.status === 404) return reply(404, { error: "no-game" });
  if (!res.ok) return reply(502, { error: "refused", status: res.status, check: res.headers.get("cf-mitigated") });
  const data = (await res.json().catch(() => null)) as { game?: { pgnHeaders?: Record<string, unknown> } } | null;
  const h = data?.game?.pgnHeaders;
  if (typeof h?.White !== "string" || typeof h.Black !== "string") return reply(502, { error: "changed" });
  const month = String(h.EndDate ?? h.Date ?? "").match(/^(\d{4})\.(\d{2})\./);
  return reply(200, { white: h.White, black: h.Black, month: month && `${month[1]}/${month[2]}` }, "public, max-age=86400");
}

const worker = {
  async fetch(request: Request): Promise<Response> {
    const m = new URL(request.url).pathname.match(/^\/api\/game\/(live|daily)\/(\d{6,20})$/);
    if (!m) return reply(404, { error: "not-found" });
    if (request.method !== "GET") return reply(405, { error: "method" });
    return whoPlayed(m[1], m[2]);
  },
};
export default worker;
