"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, countMoves, describeTime, listMonths, loadMonth, outcomeOf, sideOf, type GameRecord } from "@/lib/chesscom/api";
import { gamePath, isUsername } from "@/lib/chesscom/link";
import { saveGame } from "@/lib/store";
import { cn } from "@/lib/utils";
import { FishSays } from "./fish";
import { UsernameForm } from "./forms";
import { Card } from "./layout";
import { Button, buttonVariants } from "./ui/button";

const PAGE = 10;
const COLOR = { Won: "text-best", Lost: "text-blunder", Draw: "text-muted" };
const PROBLEM: Record<string, string> = {
  "no-player": "We couldn’t find that player on Chess.com.",
  busy: "Chess.com is busy right now. Wait a minute and try again.",
  offline: "Chess.com didn’t answer. Check your connection, turn off your VPN if you use one, and try again.",
};

function dayOf(seconds: number): string {
  const date = new Date(seconds * 1000);
  const midnight = new Date().setHours(0, 0, 0, 0);
  if (+date >= midnight) return "Today";
  if (+date >= midnight - 86_400_000) return "Yesterday";
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric" });
}

type Found = { name: string; games: GameRecord[]; months: string[] };

export function GameList() {
  const [found, setFound] = useState<Found | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const request = useRef<AbortController | null>(null);

  /** Reads months one by one until there are enough standard games to show. */
  const load = useCallback(async (from: Found, wanted: number) => {
    request.current?.abort();
    const { signal } = (request.current = new AbortController());
    setBusy(true);
    setProblem("");
    try {
      let { games, months } = from;
      if (!games.length && !months.length) months = await listMonths(from.name, signal);
      while (games.length < wanted && months.length) {
        const more = await loadMonth(months[0], signal);
        games = [...games, ...more.filter((g) => g.rules === "chess")];
        months = months.slice(1);
      }
      setFound({ name: from.name, games, months });
      setVisible(wanted);
      setBusy(false);
    } catch (e) {
      if (signal.aborted) return;
      setProblem(PROBLEM[e instanceof ApiError ? e.problem : "busy"]);
      setBusy(false);
    }
  }, []);

  const find = useCallback(
    (name: string) => {
      setFound(null);
      window.history.replaceState(null, "", `/games?u=${encodeURIComponent(name)}`);
      load({ name, games: [], months: [] }, PAGE);
    },
    [load],
  );

  useEffect(() => {
    const name = new URLSearchParams(window.location.search).get("u");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (name && isUsername(name)) find(name);
    return () => request.current?.abort();
  }, [find]);

  return (
    <>
      <UsernameForm action={busy ? "Searching…" : "Find games"} busy={busy} problem={problem} onSubmit={find} />
      {found && found.games.length === 0 && (
        <Card>
          <FishSays mood="missed" size={110}>
            <h2 className="mb-1 text-[21px] leading-tight">No games here yet</h2>
            <p>We found {found.name}, but there are no finished standard games.</p>
          </FishSays>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className={buttonVariants({ variant: "cta", size: "lg" })}>Paste a game link</a>
        </Card>
      )}
      {found && found.games.length > 0 && (
        <>
          <ul className="overflow-hidden rounded-[14px] border border-edge bg-white">
            {found.games.slice(0, visible).map((g) => {
              const side = sideOf(g, found.name);
              const [me, opponent] = side === "w" ? [g.white, g.black] : [g.black, g.white];
              const outcome = outcomeOf(me);
              return (
                <li key={g.kind + g.id} className="border-line not-first:border-t">
                  {/* A full page load; the game is saved first so it opens at once. */}
                  <a href={gamePath(g, found.name)} onPointerDown={() => saveGame(g)} className="flex min-h-[70px] items-center gap-3.5 px-4 py-3 text-ink no-underline hover:bg-soft">
                    <span className={cn("w-12 flex-none font-bold", COLOR[outcome])}>{outcome}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">vs {opponent.name} ({opponent.rating})</span>
                      <span className="block text-[15px] text-muted">
                        {describeTime(g.timeControl)} · {countMoves(g.pgn)} moves · {dayOf(g.endTime)}
                      </span>
                    </span>
                    <span className="font-bold underline">Review</span>
                  </a>
                </li>
              );
            })}
          </ul>
          {(found.games.length > visible || found.months.length > 0) && (
            <Button className="self-center" disabled={busy} onClick={() => load(found, visible + PAGE)}>
              {busy ? "Loading…" : "Show older games"}
            </Button>
          )}
        </>
      )}
    </>
  );
}
