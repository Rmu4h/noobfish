"use client";

import type { Color } from "chess.js";
import { useCallback, useEffect, useState } from "react";
import { parsePgn, type ParsedGame } from "@/lib/chess/game";
import { ApiError, findGame, sideOf, whoPlayed, type GameRecord } from "@/lib/chesscom/api";
import { gamePath, isUsername, parseGameLink, type GameRef } from "@/lib/chesscom/link";
import { loadGame, rememberedName, saveGame } from "@/lib/store";
import { FishSays } from "../fish";
import { UsernameForm, LinkForm } from "../forms";
import { Card, Page } from "../layout";
import { buttonVariants } from "../ui/button";
import { Review } from "./review";

type State =
  | { step: "loading" }
  | { step: "bad-link"; link: string }
  | { step: "ask-name"; ref: GameRef; name?: string; problem?: string }
  | { step: "too-new"; ref: GameRef; name: string }
  | { step: "unsupported" }
  | { step: "ready"; record: GameRecord; game: ParsedGame; side: Color };

const PROBLEM: Record<string, string> = {
  "no-player": "We couldn’t find that player on Chess.com.",
  "no-game": "We couldn’t find this game among that player’s games from the last two years.",
  busy: "Chess.com is busy right now. Wait a minute and try again.",
  offline: "Chess.com didn’t answer. Check your connection, turn off your VPN if you use one, and try again.",
};

function open(record: GameRecord, name: string | null): State {
  if (record.rules !== "chess") return { step: "unsupported" };
  const game = parsePgn(record.pgn);
  return game.plies.length ? { step: "ready", record, game, side: sideOf(record, name) } : { step: "unsupported" };
}

export function GameLoader() {
  const [state, setState] = useState<State>({ step: "loading" });

  /** `name` is whose games to search; `viewer` is who is looking, when that is known. */
  const search = useCallback(async (ref: GameRef, name: string, viewer = name, month?: string | null) => {
    setState({ step: "loading" });
    try {
      const record = await findGame(ref, name, month);
      await saveGame(record);
      window.history.replaceState(null, "", gamePath(ref, viewer));
      setState(open(record, viewer));
    } catch (e) {
      const problem = e instanceof ApiError ? e.problem : "no-game";
      setState(problem === "too-new" ? { step: "too-new", ref, name } : { step: "ask-name", ref, name, problem: PROBLEM[problem] });
    }
  }, []);

  useEffect(() => {
    (async () => {
      const ref = parseGameLink(window.location.pathname);
      if (!ref) return setState({ step: "bad-link", link: window.location.pathname.replace(/^\/game\/?/, "") });
      const linked = new URLSearchParams(window.location.search).get("u");
      const name = linked && isUsername(linked) ? linked : rememberedName();
      const saved = await loadGame(ref);
      if (saved) setState(open(saved, name));
      else {
        const players = await whoPlayed(ref);
        if (players) await search(ref, players.white, name, players.month);
        else if (name) await search(ref, name);
        else setState({ step: "ask-name", ref });
      }
    })();
  }, [search]);

  if (state.step === "ready") return <Review record={state.record} game={state.game} initialSide={state.side} />;

  return (
    <Page>
      <Card>
        {state.step === "loading" && (
          <FishSays mood="think" size={110}>
            <h1 className="text-2xl leading-tight">Fetching your game</h1>
            <p role="status">Getting the moves from Chess.com.</p>
          </FishSays>
        )}
        {state.step === "bad-link" && (
          <>
            <FishSays mood="oops" size={110}>
              <h1 className="mb-1 text-2xl leading-tight">We couldn’t open that game</h1>
              <p>The link looks incomplete. Copy it again from the finished game.</p>
            </FishSays>
            <LinkForm initial={state.link} problem="No game found in this link." inline />
          </>
        )}
        {state.step === "ask-name" && (
          <>
            <FishSays mood={state.problem ? "oops" : "calm"} size={110}>
              <h1 className="mb-1 text-2xl leading-tight">{state.problem ? "We couldn’t open that game" : "Who played this game?"}</h1>
              <p>
                {state.problem
                  ? "Try the username of either player. Games still in progress can’t be reviewed."
                  : "We couldn’t tell from the link alone. Type your username once and we’ll remember it on this device."}
              </p>
            </FishSays>
            <UsernameForm key={state.name} initial={state.name} action="Open game" problem={state.problem} onSubmit={(name) => search(state.ref, name)} />
          </>
        )}
        {state.step === "too-new" && (
          <>
            <FishSays mood="think" size={110}>
              <h1 className="mb-1 text-2xl leading-tight">This game isn’t listed yet</h1>
              <p>Chess.com needs a little time to publish finished games. Try again in a few minutes.</p>
            </FishSays>
            <button type="button" className={buttonVariants({ variant: "cta", size: "xl" })} onClick={() => search(state.ref, state.name)}>
              Try again
            </button>
          </>
        )}
        {state.step === "unsupported" && (
          <FishSays mood="missed" size={110}>
            <h1 className="mb-1 text-2xl leading-tight">We can’t review this one</h1>
            <p>NoobFish works with standard chess games that have at least one move.</p>
          </FishSays>
        )}
        {state.step !== "loading" && (
          <a href="/games" className="flex min-h-11 items-center text-link underline hover:text-ink">Find your game by username</a>
        )}
      </Card>
    </Page>
  );
}
