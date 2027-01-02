# NoobFish

@AGENTS.md

## What it is
Free review of Chess.com games: steps through every move and explains the ones that mattered.

## Stack
Next.js (static export) + TypeScript + Tailwind. Hosted on Cloudflare as static files, plus one small Worker (`worker/`) for `/api/game/`.
chess.js for rules, Stockfish 19 lite (WASM) in a Web Worker, Dexie for IndexedDB.

## Commands
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run lint`
- `npm run build` writes `out/`; `npm run preview` serves it with Cloudflare's routing
- Deploy: push to `main`

## Structure
- `app/` pages. `/game` serves every `/game/live/<id>` address (see `public/_redirects`)
- `app/learn/` guides for search visitors, listed on `/learn`: add them to `lib/guides.ts`, put their positions in `lib/examples.ts` (checked by a test)
- `components/` UI; `components/review/` the review screens; `components/ui/` shadcn-style primitives
- `lib/analysis/` engine, classification rules, explanations
- `lib/chess/` positions, material and opening book (rebuilt by `scripts/build-book.mjs`); `lib/chesscom/` links and the official API; `lib/store.ts` browser storage; `lib/sound.ts` move sounds (files in `public/sounds/`)
- `public/data/` the data behind the two Lichess studies, made by `scripts/missed-chances.py` and `scripts/missed-mates.py`
- `tests/` Vitest; analysis tests run the real engine

## Rules
- English UI only.
- Heavy computation in Web Workers only.
- No GPL UI libraries. Stockfish stays a separate, unmodified worker file.
- Do not use Chess.com's pieces, icons, fonts, colors or feature names. Describe compatibility only ("for Chess.com games").
- Games come only from the official Chess.com API, one request at a time.
- One exception, chosen by the owner: `worker/` asks an undocumented Chess.com address who played a game. The site must work without it. If Chess.com refuses, never work around it.
- Explanations state only what the code has verified on the board.
- Raise `RULES_VERSION` in `lib/store.ts` when rules or explanations change.
- This repository may be public: no secrets and no internal documents.
