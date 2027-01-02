import { readFileSync } from "node:fs";
import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { MatePuzzle } from "@/components/mate-puzzle";
import { count, percent, RateChart } from "@/components/rate-chart";
import { MATE_PUZZLES } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.mates;
const FILE = "/data/missed-mates-2026-12.csv";
const DETAILS = "/data/missed-mates-details-2026-12.csv";

export const metadata: Metadata = {
  title: "Missed mate in one by rating: 37,605 positions",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
const cell = "border-b border-line py-2.5 pr-3 align-top";
const number = `${cell} text-right tabular-nums`;

/** Both files are made by scripts/missed-mates.py. Read when the site is built, so the page and the files can’t differ. */
const read = (file: string) =>
  readFileSync(`${process.cwd()}/public${file}`, "utf8").trim().split("\n").slice(1).map((line) => line.split(","));

const KEYS = ["players", "mates", "missed", "playersMissed", "won", "drew", "lost"] as const;
type Sums = Record<(typeof KEYS)[number], number>;
const ROWS = read(FILE).map(([time, rating, ...n]) => ({
  time,
  rating: rating.replace("-", "–").replace("under", "Under"),
  ...(Object.fromEntries(KEYS.map((k, i) => [k, +n[i]])) as Sums),
}));
const sum = (rows: Sums[]) => Object.fromEntries(KEYS.map((k) => [k, rows.reduce((a, r) => a + r[k], 0)])) as Sums;
const ALL = sum(ROWS);
const BLITZ = sum(ROWS.filter((r) => r.time === "Blitz"));
const RAPID = sum(ROWS.filter((r) => r.time === "Rapid"));
const BANDS = [...new Set(ROWS.map((r) => r.rating))].map((rating) => ({ rating, ...sum(ROWS.filter((r) => r.rating === rating)) }));
const band = (start: string) => BANDS.find((b) => b.rating.startsWith(start))!;

const detail = (group: string, names: [key: string, name: string][]) =>
  names.map(([key, name]) => {
    const [, , mates, missed] = read(DETAILS).find((r) => r[0] === group && r[1] === key)!;
    return { name, part: +missed, whole: +mates };
  });
const PIECES = detail("piece", [["bishop", "Bishop"], ["knight", "Knight"], ["pawn", "Pawn"], ["queen", "Queen"], ["rook", "Rook"]]);
const CLOCK = detail("clock", [["under 10 seconds", "Under 10 s"], ["10 to 29 seconds", "10–29 s"], ["30 to 59 seconds", "30–59 s"], ["1 to 3 minutes", "1–3 min"], ["3 minutes and up", "3 min or more"]]);

const rate = (r: { missed: number; mates: number }) => `${percent(r.missed, r.mates)}%`;

export default function MissedMates() {
  return (
    <Article info={info} cta="Did you miss a mate in your last game?" checked="Data: Lichess open database, December 2026.">
      <p>
        <strong>When chess players have a mate in one, they miss it about one time in three.</strong> We found{" "}
        {count(ALL.mates)} such positions in 79,225 blitz and rapid games from Lichess. In {rate(ALL)} of them, the player made
        another move.
      </p>

      <h2>Beginners miss half, strong players still miss one in four or five</h2>
      <RateChart
        title="Mates in one missed, by rating"
        note="Share of positions with a mate in one where the player made another move. Lichess blitz and rapid ratings."
        rows={BANDS.map((b) => ({ name: b.rating, part: b.missed, whole: b.mates }))}
      />
      <p>
        Under 800, players miss {rate(band("Under"))} of their mates in one. At 1200 to 1399 it is {rate(band("1200"))}, and at
        2000 to 2199 it is still {rate(band("2000"))}. The last bar is higher than the one before it, but it stands on only{" "}
        {band("2400").mates} positions, so that step may be chance.
      </p>

      <h2>Try three that strong players missed</h2>
      <p>These positions are from real games. Each has exactly one move that gives checkmate.</p>
      {MATE_PUZZLES.map((p) => <MatePuzzle key={p.fen} puzzle={p} />)}

      <h2>Bishop mates are missed most often</h2>
      <RateChart
        title="Mates in one missed, by the piece that gives mate"
        note="Positions where only one kind of piece could give checkmate."
        rows={PIECES}
      />
      <p>
        Players miss almost half of the mates a bishop could give, and {percent(PIECES[4].part, PIECES[4].whole)}% of those with a
        rook. So when the king looks short of squares, check every check, and start with the bishops and knights.
      </p>

      <h2>A short clock is not the main reason</h2>
      <RateChart title="Mates in one missed, by time left" note="Time on the player’s own clock before the move." rows={CLOCK} />
      <p>
        With less than ten seconds left, players miss more. But with three minutes or more they still miss{" "}
        {percent(CLOCK[4].part, CLOCK[4].whole)}%. In blitz games the rate is {rate(BLITZ)}, and in rapid games {rate(RAPID)}.
      </p>

      <h2>Most players win anyway</h2>
      <p>
        In {count(ALL.playersMissed)} cases a player missed at least one mate in one during a game. They still won{" "}
        {percent(ALL.won, ALL.playersMissed)}% of those games, drew {percent(ALL.drew, ALL.playersMissed)}% and lost{" "}
        {percent(ALL.lost, ALL.playersMissed)}%. A side that can give mate is usually far ahead. Other chances are less
        forgiving: see <Link className={link} href={GUIDES.study.path}>how often players miss a chance of any kind</Link>.
      </p>

      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline hover:decoration-2">All the numbers</summary>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead>
              <tr>
                <th className={cell}>Rating</th>
                <th className={number}>Mates in one</th>
                <th className={number}>Missed</th>
                <th className={number}>Share</th>
              </tr>
            </thead>
            <tbody>
              {BANDS.map((b) => (
                <tr key={b.rating}>
                  <th className={cell}>{b.rating}</th>
                  <td className={number}>{count(b.mates)}</td>
                  <td className={number}>{count(b.missed)}</td>
                  <td className={number}>{rate(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p>
        Download the data: <a className={link} href={FILE} download>by rating</a> and{" "}
        <a className={link} href={DETAILS} download>by piece and time left</a> (CSV). You are free to use it and the charts. Please
        link to this page.
      </p>

      <h2>How we counted</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>
          <strong>Games.</strong> The same 79,225 games as in{" "}
          <Link className={link} href={GUIDES.study.path}>our study of missed chances</Link>: rated blitz and rapid from the December
          2026 file of the <a className={link} href="https://database.lichess.org/">Lichess open database</a>, without bots.
        </li>
        <li><strong>A mate in one.</strong> We tried every legal move in every position and checked whether it gave checkmate. No engine was needed.</li>
        <li><strong>Missed.</strong> The player made a move that was not checkmate. If the mate was still there on the next move, it counts again.</li>
      </ul>

      <h2>What the numbers can’t tell you</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>We used only games that already had a computer analysis, about one in nine. Players choose which games to analyze, so these games may not be typical.</li>
        <li>These are Lichess ratings. They usually run higher than Chess.com ratings for the same player.</li>
        <li>Some players saw the mate and chose another winning move. They count as a miss too.</li>
        <li>If a player ran out of time or resigned without moving, that position is not counted.</li>
      </ul>
    </Article>
  );
}
