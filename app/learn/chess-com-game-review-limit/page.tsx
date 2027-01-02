import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.limit;

export const metadata: Metadata = {
  title: "Chess.com game review limit: how many are free?",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
const cell = "border-b border-line py-3 pr-4 align-top";

const PLANS = [
  ["Free", "1 a day"],
  ["Gold", "1 a day"],
  ["Platinum", "Unlimited"],
  ["Diamond", "Unlimited, with coach explanations on every move"],
];

const OPTIONS = [
  ["Self Analysis on Chess.com", "No daily number given", "Shows the engine’s view of each move. You work out the reasons yourself."],
  ["Lichess", "40 games a day", "You need a free account and the PGN of your game. Imported games are public."],
  ["NoobFish", "No daily limit", "No account. You only need the game link. The analysis runs on your own device."],
];

export default function Limit() {
  return (
    <Article info={info} cta="Review your next game here" checked="The limits above were checked on the same day.">
      <p>
        <strong>A free Chess.com account gets one full game review a day.</strong> Gold gets the same number. Platinum and
        Diamond have no limit.
      </p>
      <table className="w-full border-collapse text-left text-base">
        <thead>
          <tr>
            <th className={cell}>Chess.com plan</th>
            <th className={cell}>Full game reviews</th>
          </tr>
        </thead>
        <tbody>
          {PLANS.map(([plan, reviews]) => (
            <tr key={plan}>
              <th className={cell}>{plan}</th>
              <td className={cell}>{reviews}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        These numbers come from Chess.com’s own{" "}
        <a className={link} href="https://support.chess.com/en/articles/8562418-what-does-each-level-of-premium-membership-get-me">membership page</a>{" "}
        and <a className={link} href="https://www.chess.com/article/view/chesscom-features">feature list</a>. Plans change, so
        check there before you pay for one.
      </p>

      <h2>What doesn’t use up your free review</h2>
      <p>
        Opening a review you already have is free. Chess.com’s{" "}
        <a className={link} href="https://support.chess.com/en/articles/8584089-how-does-game-review-work">help page</a> says it
        doesn’t count against the daily limit, and you can find the game again in your archive. The page doesn’t say what time
        the limit resets.
      </p>

      <h2>Three free ways to check more games</h2>
      <table className="w-full border-collapse text-left text-base">
        <thead>
          <tr>
            <th className={cell}>Where</th>
            <th className={cell}>Limit</th>
            <th className={cell}>Good to know</th>
          </tr>
        </thead>
        <tbody>
          {OPTIONS.map(([where, limit, note]) => (
            <tr key={where}>
              <th className={cell}>{where}</th>
              <td className={cell}>{limit}</td>
              <td className={cell}>{note}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="mt-2 text-xl font-bold">Self Analysis on Chess.com</h3>
      <p>
        After a game, click the magnifying glass at the bottom of the analysis tab. You get the engine’s evaluation and can try
        your own moves. This is a good choice when you have one question, such as “what if I had taken the rook?”
      </p>

      <h3 className="mt-2 text-xl font-bold">Lichess</h3>
      <p>
        <a className={link} href="https://support.chess.com/en/articles/8705305-how-do-i-get-a-pgn-of-my-game">Get the PGN</a> of your
        Chess.com game, paste it on the <a className={link} href="https://lichess.org/paste">Lichess import page</a> and request
        a computer analysis. Lichess <a className={link} href="https://lichess.org/features">allows 40 games a day</a>. It can
        also turn your mistakes into positions to solve again. Use a Lichess study if you want the game to stay private.
      </p>

      <h3 className="mt-2 text-xl font-bold">NoobFish</h3>
      <p>
        This is our own site, so here are its limits too. It reads only finished standard games from Chess.com, and it can’t open
        a PGN. The engine runs in your browser, so a phone may need more time than a computer. In return, you skip the PGN step,
        and the moves that mattered come with a short reason. Paste a link below or{" "}
        <Link className={link} href="/games">find a game by username</Link>.
      </p>

      <h2>Which game deserves your one review</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li><strong>A game you lost and don’t know why.</strong> If you already know the move that lost it, you need the review less.</li>
        <li><strong>A longer game.</strong> You had time to think, so the mistakes show how you think and not only how fast you move.</li>
        <li><strong>A game you have looked through yourself first.</strong> Guess the turning point, then compare it with the engine.</li>
      </ul>
      <p>
        If a review marks a move and you can’t see what is wrong with it, read{" "}
        <Link className={link} href={GUIDES.blunder.path}>why a move is a blunder</Link> or{" "}
        <Link className={link} href={GUIDES.miss.path}>what a miss is</Link>.
      </p>
    </Article>
  );
}
