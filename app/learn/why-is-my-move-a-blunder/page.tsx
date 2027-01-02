import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { ExampleBoard } from "@/components/example-board";
import { cpToWin, RULES } from "@/lib/analysis/rules";
import { BLUNDER_EXAMPLES, readExample } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.blunder;

export const metadata: Metadata = {
  title: "Why is my move a blunder? 3 examples",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
/** Winning chance lost between two engine scores, in pawns. */
const lost = (from: number, to: number) => Math.round(cpToWin(from * 100) - cpToWin(to * 100));

export default function Blunder() {
  const { fork, backRank, quiet } = BLUNDER_EXAMPLES;
  return (
    <Article info={info} cta="See why your move was a blunder">
      <p>
        <strong>A move is a blunder when your opponent’s best reply takes away a large part of your winning chances.</strong>{" "}
        That is why blunders are hard to see: your move can look fine, or even win a pawn. The reason is in the move that
        comes next.
      </p>

      <h2>Example 1: the free pawn that costs a knight</h2>
      <p>
        Black’s pawn on e5 has no defender, so White takes it. The problem is Qa5+. The queen gives check and attacks the
        knight on e5 along the rank. White has to deal with the check, and then the knight is gone.
      </p>
      <ExampleBoard example={readExample(fork)} label="White knight on f3 can take the pawn on e5. Black’s queen on d8 can then go to a5 with check." />
      <p>
        White got a pawn and lost a knight. The winning chance dropped from {fork.wins[1]}% to {fork.wins[2]}%. When something
        looks free, look for a check that also attacks the piece you would take it with.
      </p>

      <h2>Example 2: the rook that had another job</h2>
      <p>
        The pawn on a7 is free too, and nothing attacks the rook after Rxa7. But that rook was the only piece guarding
        White’s first rank. Once it leaves, Rd1 is checkmate, because White’s own pawns block the king.
      </p>
      <ExampleBoard example={readExample(backRank)} label="White rook on a1 can take the pawn on a7. Black’s rook on d8 then checkmates on d1. White’s king on g1 is behind its own pawns." />
      <p>
        Moving a pawn first, such as h4, gives the king a way out. Before you move a piece, ask what it was protecting where
        it stood.
      </p>

      <h2>Example 3: nothing was lost, and it is still a blunder</h2>
      <p>
        Now you are Black, and only one pawn is left. Ke8 draws and Kd8 loses. After Ke8, the game can end in stalemate. After
        Kd8, White’s king comes to d6 and the pawn becomes a queen.
      </p>
      <ExampleBoard example={readExample(quiet)} label="Black king on e7, white king on e5 and white pawn on e6, seen from Black’s side. Black draws with king to e8 and loses with king to d8." />
      <p>
        No piece was taken, but a draw turned into a loss. After Kd8, White still has to find
        the win. The guide to <Link className={link} href={GUIDES.miss.path}>misses</Link> shows what happens when White
        doesn’t.
      </p>

      <h2>Why some lost pieces are not blunders</h2>
      <p>
        NoobFish calls a move a blunder when it loses {RULES.blunder} percentage points of winning chance or more. The number
        of pawns alone doesn’t decide it. Here are two moves that each cost three pawns on the engine’s scale:
      </p>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li>From 9 pawns ahead to 6 ahead, you lose {lost(9, 6)} points. You are still winning, so it isn’t a blunder.</li>
        <li>From 1 pawn ahead to 2 behind, you lose {lost(1, -2)} points. That is a blunder.</li>
      </ul>
      <p>Other sites set their own limits, so the same move can be a mistake on one site and a blunder on another.</p>

      <h2>How to find the reason yourself</h2>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        <li><strong>Look at the reply first.</strong> Put your move on the board and find your opponent’s best answer.</li>
        <li><strong>Go through checks, then captures, then threats.</strong> In the first two examples the answer was a check.</li>
        <li><strong>Ask what your piece left behind.</strong> It may have guarded a piece, a square or a whole rank.</li>
        <li><strong>Play the line to the end.</strong> If the reply looks harmless, keep going until a piece falls or a pawn promotes.</li>
      </ol>
      <p>
        NoobFish does this for your own games. It marks each blunder and gives the reason it found, and you can play the
        line out on the board. Paste a link below or <Link className={link} href="/games">find a game by username</Link>.
      </p>
    </Article>
  );
}
