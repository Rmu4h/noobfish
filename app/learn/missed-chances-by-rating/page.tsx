import { readFileSync } from "node:fs";
import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { RULES } from "@/lib/analysis/rules";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.study;
const FILE = "/data/missed-chances-2026-12.csv";

export const metadata: Metadata = {
  title: "Missed chances in chess by rating: 79,225 games",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
const cell = "border-b border-line py-2.5 pr-3 align-top";
const number = `${cell} text-right tabular-nums`;
const count = (n: number) => n.toLocaleString("en-US");
const percent = (part: number, whole: number) => Math.round((100 * part) / whole);

/** One side of one game counts as one player. */
type Row = { time: string; rating: string; players: number; chances: number; missed: number };

/** Made by scripts/missed-chances.py. Read when the site is built, so the page and the file can’t differ. */
const ROWS: Row[] = readFileSync(`${process.cwd()}/public${FILE}`, "utf8")
  .trim()
  .split("\n")
  .slice(1)
  .map((line) => line.split(","))
  .map(([time, rating, players, , chances, missed]) => ({ time, rating, players: +players, chances: +chances, missed: +missed }));

const sum = (rows: Row[]) =>
  rows.reduce((a, r) => ({ players: a.players + r.players, chances: a.chances + r.chances, missed: a.missed + r.missed }), { players: 0, chances: 0, missed: 0 });
const MAIN = ROWS.filter((r) => r.time === "Blitz" || r.time === "Rapid");
const ALL = sum(MAIN);
const BANDS = [...new Set(MAIN.map((r) => r.rating))].map((rating) => {
  const rows = MAIN.filter((r) => r.rating === rating);
  const of = (time: string) => rows.find((r) => r.time === time)!;
  return { rating: rating.replace("-", "–").replace("under", "Under"), ...sum(rows), blitz: of("Blitz"), rapid: of("Rapid") };
});
/** The axis ends here, so that the longest bar leaves room for its number. */
const SCALE = 55;

export default function Study() {
  const first = BANDS[0];
  const middle = BANDS.find((b) => b.rating.startsWith("1200"))!;
  const last = BANDS[BANDS.length - 1];
  return (
    <Article info={info} cta="How many chances did you miss?" checked="Data: Lichess open database, December 2026.">
      <p>
        <strong>When an opponent makes a big mistake, chess players fail to punish it about one time in three.</strong> We
        counted {count(ALL.chances)} such mistakes in {count(ALL.players / 2)} blitz and rapid games from Lichess. In{" "}
        {percent(ALL.missed, ALL.chances)}% of them, the reply threw away a big part of the chance, or all of it.
      </p>

      <h2>The stronger the player, the fewer chances slip by</h2>
      <figure>
        <figcaption className="mb-3 text-base">
          <span className="font-semibold">Chances missed, by rating</span>
          <span className="block text-muted">Share of the opponent’s big mistakes that went unpunished. Lichess blitz and rapid ratings.</span>
        </figcaption>
        <ul className="flex flex-col">
          {BANDS.map((b) => (
            <li key={b.rating} className="group relative flex items-center gap-3 py-1.5">
              <span className="w-24 flex-none text-[15px]">{b.rating}</span>
              <span className="flex flex-1 items-center gap-2">
                <span className="h-5 flex-none rounded-r-[4px] bg-missed group-hover:brightness-125" style={{ width: `${(percent(b.missed, b.chances) / SCALE) * 100}%` }} />
                <span className="text-[15px] font-semibold tabular-nums">{percent(b.missed, b.chances)}%</span>
              </span>
              <span aria-hidden className="pointer-events-none absolute top-full right-0 z-10 hidden rounded-lg border border-edge bg-white px-3 py-2 text-[15px] shadow-md group-hover:block">
                <strong>{count(b.missed)}</strong> missed of {count(b.chances)}
              </span>
            </li>
          ))}
        </ul>
      </figure>
      <p>
        Players under 800 miss {percent(first.missed, first.chances)}% of their chances. At 2400 and above it is{" "}
        {percent(last.missed, last.chances)}%. The rate falls at every step in between, but it never gets close to zero. Even
        very strong players let almost one big mistake in four go.
      </p>

      <h2>What that means for one game</h2>
      <p>
        A player rated 1200 to 1399 gets {(middle.chances / middle.players).toFixed(1)} chances in an average game and misses{" "}
        {(middle.missed / middle.players).toFixed(1)} of them. Under 800 it is {(first.missed / first.players).toFixed(1)} missed
        chances a game. So if you are not sure where to look in your last game, look at the moves right after your
        opponent’s mistakes. You will often find something.
      </p>

      <h2>Does more time help?</h2>
      <p>
        Less than you might expect. Blitz players missed {percent(sum(MAIN.filter((r) => r.time === "Blitz")).missed, sum(MAIN.filter((r) => r.time === "Blitz")).chances)}%
        and rapid players {percent(sum(MAIN.filter((r) => r.time === "Rapid")).missed, sum(MAIN.filter((r) => r.time === "Rapid")).chances)}%.
        In rapid, stronger players missed fewer chances than in blitz, and players under 1000 missed a little more. Be careful
        with this comparison: blitz and rapid ratings are separate, so the same number doesn’t mean the same strength.
      </p>

      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline hover:decoration-2">All the numbers</summary>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr>
                <th className={cell}>Rating</th>
                <th className={number}>Chances</th>
                <th className={number}>Missed</th>
                <th className={number}>Blitz</th>
                <th className={number}>Rapid</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((b) => (
                <tr key={b.rating}>
                  <th className={cell}>{b.rating}</th>
                  <td className={number}>{count(b.chances)}</td>
                  <td className={number}>{percent(b.missed, b.chances)}%</td>
                  <td className={number}>{percent(b.blitz.missed, b.blitz.chances)}%</td>
                  <td className={number}>{percent(b.rapid.missed, b.rapid.chances)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p>
        <a className={link} href={FILE} download>Download the data</a> (CSV, with bullet and classical too). You are free to use it
        and the chart. Please link to this page.
      </p>

      <h2>How we counted</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>
          <strong>Games.</strong> We took 40 slices, evenly spread over the December 2026 file of the{" "}
          <a className={link} href="https://database.lichess.org/">Lichess open database</a>. That gave 944,786 rated games. We kept
          those that already had a computer analysis, and left out games with bots.
        </li>
        <li>
          <strong>A chance.</strong> The opponent’s move raised the player’s winning chance by {RULES.missedGift} percentage points or
          more. The winning chance comes from Lichess’s engine scores and{" "}
          <Link className={link} href={GUIDES.method.path}>the same formula we use in our reviews</Link>.
        </li>
        <li>
          <strong>Missed.</strong> The reply lowered that chance by {RULES.blunder} points or more. Some of these replies are{" "}
          <Link className={link} href={GUIDES.miss.path}>misses</Link>, and some are so bad that our review would call them blunders.
        </li>
        <li><strong>Not counted.</strong> Mistakes with no reply, because the game ended right after them.</li>
      </ul>

      <h2>What the numbers can’t tell you</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>Only about one game in nine had a computer analysis. Players choose which games to analyze, so these games may not be typical.</li>
        <li>These are Lichess ratings. They usually run higher than Chess.com ratings for the same player.</li>
        <li>An engine sees chances that are very hard for a person to find. Missing one is not always a simple oversight.</li>
        <li>The margin of error is about one point at most in every rating group of the chart. It covers chance alone, not the limits above.</li>
      </ul>
    </Article>
  );
}
