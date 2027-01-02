import { useEffect, useRef, useState } from "react";
import { rateLastMove, type Rating } from "@/lib/analysis/analyze";
import { startBrowserEngine, type Engine, type UciEngine } from "@/lib/analysis/engine";
import { branch, type ParsedGame, type Variation } from "@/lib/chess/game";

const keyOf = ({ from, steps }: Variation, step: number) => [from, ...steps.slice(0, step + 1).map((s) => s.uci)].join(" ");

/**
 * Rates the moves a visitor tries, one after another. They get an engine of their own,
 * so the analysis of the game goes on meanwhile. It starts with the first such move.
 */
export function useRatings(game: ParsedGame, variation: Variation | null) {
  const [ratings, setRatings] = useState<Record<string, Rating | "failed">>({});
  const engine = useRef<Promise<UciEngine> | null>(null);
  /** The engine takes one search at a time, so each job waits for the one before it. */
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(
    () => () => {
      engine.current?.then((e) => e.quit(), () => {});
      engine.current = null;
    },
    [],
  );

  const next = variation?.steps.findIndex((_, i) => !ratings[keyOf(variation, i)]) ?? -1;
  const key = variation && next >= 0 ? keyOf(variation, next) : null;
  useEffect(() => {
    if (!key) return;
    let live = true;
    const job = async () => {
      if (!live) return;
      try {
        const started = await (engine.current ??= startBrowserEngine());
        // The visitor may have moved on. Then the remaining searches are skipped.
        const current: Engine = {
          search: (...args) => (live ? started.search(...args) : Promise.reject(new Error("Not needed any more"))),
          quit: () => {},
        };
        const [from, ...ucis] = key.split(" ");
        const rating = await rateLastMove(branch(game, Number(from), ucis), current);
        if (live) setRatings((r) => ({ ...r, [key]: rating }));
      } catch (e) {
        if (!live) return;
        console.error(e);
        // The next move gets a fresh engine.
        engine.current?.then((broken) => broken.quit(), () => {});
        engine.current = null;
        setRatings((r) => ({ ...r, [key]: "failed" }));
      }
    };
    queue.current = queue.current.then(job);
    return () => {
      live = false;
    };
  }, [key, game]);

  return variation?.steps.map((_, i) => ratings[keyOf(variation, i)]) ?? [];
}
