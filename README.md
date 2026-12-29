# NoobFish

Free review of Chess.com games: blunders, missed chances and brilliant moves, with a short reason for each. No login, no limits. Everything is calculated in the visitor's browser.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # rules, Chess.com client and full analysis with the real engine
npm run typecheck
npm run lint
```

`npm run build` writes the static site to `out/`. `npm run preview` serves that folder the way Cloudflare does.

## Deploy (Cloudflare)

The site is static files plus one small Worker for `/api/game/`, described in `wrangler.jsonc`. In Cloudflare: **Workers & Pages → Create application → GitHub → this repository**. Keep the project name `noobfish`, as in `wrangler.jsonc`, then:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Production branch | `main` |

Every push to `main` then deploys by itself. Add the domain under the Worker's **Settings → Domains & Routes**.

## Environment variables

| Name | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_DONATE_URL` | Cloudflare build variables | Optional. Shows the "Buy a coffee" link |

## How it works

1. **Address.** Game ids are unknown at build time, so `public/_redirects` serves the single `/game` page for every `/game/*` address, and the page reads the id from the address.
2. **Game.** `lib/chesscom/api.ts` reads the player's monthly archives from the official [Published-Data API](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it). That API has no lookup by game id, so `worker/` first asks an undocumented Chess.com address who played the game. If that fails, the page asks for a username and remembers it.
3. **Analysis.** `lib/analysis/analyze.ts` scans every move with Stockfish, then checks each suspected key moment again at greater depth.
4. **Verdict.** Thresholds are in `lib/analysis/rules.ts`. Explanations are in `lib/analysis/explain.ts` and only state facts checked on the board. After changing either, raise `RULES_VERSION` in `lib/store.ts` so saved reviews are redone.

Stockfish is GPL-3. It stays an unmodified, separate worker file, copied from npm to `public/engine/` before each build.
