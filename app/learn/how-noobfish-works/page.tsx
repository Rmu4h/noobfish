import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { CHECK, SCAN } from "@/lib/analysis/analyze";
import { cpToWin, moveAccuracy, RULES } from "@/lib/analysis/rules";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.method;

export const metadata: Metadata = {
  title: "How NoobFish works: winning chance, blunders, accuracy",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
const cell = "border-b border-line py-3 pr-4 align-top";

const LABELS = [
  ["Brilliant", "text-brilliant-text", "A piece sacrifice that is the best move or almost, when nothing simpler was about as good."],
  ["Best", "text-best", "The engine’s own choice."],
  ["Good", "text-good", `Another move that loses less than ${RULES.mistake} points.`],
  ["Mistake", "text-mistake", `Loses from ${RULES.mistake} to ${RULES.blunder} points.`],
  ["Missed chance", "text-missed", `Your opponent gave you ${RULES.missedGift} points or more, and your reply lost at least ${RULES.blunder}, without leaving you clearly worse than before that gift.`],
  ["Blunder", "text-blunder", `Loses ${RULES.blunder} points or more, and is not a missed chance.`],
];

const seconds = (ms: number) => ms / 1000;

export default function Method() {
  return (
    <Article info={info} cta="Try it on your game" checked="The limits and engine settings are read from the code that reviews your game.">
      <p>
        <strong>NoobFish runs a chess engine on your device, turns its scores into winning chances, and marks the moves that lost
        a large part of them.</strong> This page explains each step, so you can judge how much to trust a label.
      </p>

      <h2>The engine</h2>
      <p>
        We use Stockfish 19 in its lite version, which is small enough to run in a browser. It looks at every position in the
        game, and at some of them again:
      </p>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li><strong>First pass.</strong> Every position, up to {SCAN.depth} half-moves deep or {seconds(SCAN.ms)} seconds.</li>
        <li><strong>Second look.</strong> Possible mistakes, blunders, missed chances and brilliant moves, up to {CHECK.depth} half-moves deep or {seconds(CHECK.ms)} seconds. The label comes from this look.</li>
      </ul>
      <p>The time limit means that a slow phone may search less deeply than a fast computer, and a close call can get a different label.</p>

      <h2>Winning chance</h2>
      <p>
        Engines score a position in pawns. We turn that into a percentage with the{" "}
        <a className={link} href="https://lichess.org/page/accuracy">formula published by Lichess</a>, because a pawn matters a
        lot in an equal game and very little when you are a queen ahead.
      </p>
      <table className="w-full border-collapse text-left text-base">
        <thead>
          <tr>
            <th className={cell}>Engine score</th>
            <th className={cell}>Winning chance</th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3, 5, 9].map((pawns) => (
            <tr key={pawns}>
              <td className={cell}>{pawns ? `+${pawns}` : "0"}</td>
              <td className={cell}>{Math.round(cpToWin(pawns * 100))}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>The formula is the same for every player. It doesn’t know your rating or how much time you had left.</p>

      <h2>Labels</h2>
      <p>A label depends on how many percentage points of winning chance a move lost.</p>
      <table className="w-full border-collapse text-left text-base">
        <thead>
          <tr>
            <th className={cell}>Label</th>
            <th className={cell}>What it means</th>
          </tr>
        </thead>
        <tbody>
          {LABELS.map(([label, color, meaning]) => (
            <tr key={label}>
              <th className={`${cell} ${color}`}>{label}</th>
              <td className={cell}>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        The guides to <Link className={link} href={GUIDES.brilliant.path}>brilliant moves</Link>,{" "}
        <Link className={link} href={GUIDES.miss.path}>misses</Link> and{" "}
        <Link className={link} href={GUIDES.blunder.path}>blunders</Link> show each of them on a board. Known opening moves are
        marked as book moves.
      </p>

      <h2>Explanations</h2>
      <p>
        The text next to a move is not written by an AI chatbot. The code looks for a concrete reason on the board, such as a
        piece that can be taken, a fork or a forced checkmate. When it finds none, it only says how the winning chance
        changed.
      </p>

      <h2>Accuracy</h2>
      <p>
        Each move gets a score with the formula from the same Lichess page. A move that loses nothing gets{" "}
        {Math.round(moveAccuracy(0))}, and one that loses {RULES.blunder} points gets {Math.round(moveAccuracy(RULES.blunder))}.
        We take the average of your moves and then lower it with a fixed curve, so the result is closer to the numbers
        Chess.com players are used to. We fitted the curve on 56 games and tested it on 21 others. There it was off by 5 points on
        average, so don’t expect the same number as on another site.
      </p>

      <h2>“Played like”</h2>
      <p>
        This is a rough estimate, not a rating. It compares your accuracy with that of players in 68 rated Lichess games,
        converts the result to the Chess.com scale, and averages it with the ratings of both players. One game is too small a
        sample to say how strong you are.
      </p>

      <h2>What it can get wrong</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>A short search can miss a very deep idea. Longer analysis may change the verdict.</li>
        <li>The engine expects perfect replies. A move it dislikes can still be hard for a person to answer.</li>
        <li>Only finished standard games from Chess.com work. Variants and PGN files don’t.</li>
      </ul>
    </Article>
  );
}
