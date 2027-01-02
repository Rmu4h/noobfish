import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { ExampleBoard } from "@/components/example-board";
import { readExample, REVIEW_EXAMPLES } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.review;

export const metadata: Metadata = {
  title: "How to review your chess games for free in 5 steps",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";

export default function Review() {
  const { fork, queen } = REVIEW_EXAMPLES;
  return (
    <Article info={info} cta="Review your last game">
      <p>
        <strong>Don’t study every move. Find the two or three that changed the game, and learn why.</strong> Here is how to do
        it, using one example game. We made the game up. You are White, and you win by checkmate on move 28.
      </p>

      <h2>1. Guess first, without the engine</h2>
      <p>
        Play through the game once and write down two things: the move where you think it turned, and a move you weren’t sure
        about. This takes a few minutes. It shows you the difference between what you saw and what was there, and the engine
        can’t show you that later.
      </p>

      <h2>2. Let the engine find the moves that mattered</h2>
      <p>
        Now run the review and go straight to the marked moves. In this game, White made 28 moves, and only three of them are
        marked as errors. Small losses in the other moves can wait.
      </p>

      <h2>3. Find the reason for each blunder</h2>
      <p>
        Black has just played the knight to d4. It attacks your queen, so you move the queen to g3. But the knight also attacks
        the pawn on c2. Black can take it with check and attack your rook on a1 at the same time. Qd1 saves the queen and
        guards c2.
      </p>
      <ExampleBoard example={readExample(fork)} label="White queen on f3 is attacked by a black knight on d4. The knight can also take the pawn on c2, with check to the white king on e1." />
      <p>
        Your winning chance falls from {fork.wins[1]}% to {fork.wins[2]}%. Say the reason in your own words: “I moved the
        attacked piece and didn’t look at what else the knight attacks.” If you can’t find the reason, see{" "}
        <Link className={link} href={GUIDES.blunder.path}>why a move is a blunder</Link>.
      </p>

      <h2>4. Look for the chances you missed</h2>
      <p>
        Seven moves later, Black’s queen takes a pawn on d3 with check. You step out of check with the king. But nothing guards
        the queen, and your knight could simply take it.
      </p>
      <ExampleBoard example={readExample(queen)} label="Black queen on d3 gives check to the white king on f1. White knight on e5 can take the queen." />
      <p>
        These moments are easy to skip, because you lost nothing. That is why they are worth a separate look. You can read more
        about them in <Link className={link} href={GUIDES.miss.path}>what a miss is</Link>.
      </p>

      <h2>5. Write one sentence to remember</h2>
      <p>
        Put the two moments side by side. Both times Black had just moved, and you answered the first thing you saw: the attack
        on the queen, then the check. So the sentence for this game is:
      </p>
      <p className="border-l-4 border-gold pl-4 font-semibold">
        Before I answer a threat, I look at everything the last move changed.
      </p>
      <p>
        One sentence is enough for one game. After ten games, read your sentences together. If one of them keeps coming back,
        you know what to practice.
      </p>

      <h2>Three common mistakes</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li><strong>Reviewing only the games you lost.</strong> You won this one, and it still had two blunders and a missed queen.</li>
        <li><strong>Learning the engine’s move by heart.</strong> You will hardly ever get the same position again. The reason is what you can use.</li>
        <li><strong>Staying too long on one move.</strong> The third marked move in this game needs a long line to explain. If a reason isn’t clear after a few minutes, go on to the next move.</li>
      </ul>

      <h2>Where to do it for free</h2>
      <p>
        NoobFish marks these moves and explains them, without an account or a daily limit. Paste a link below or{" "}
        <Link className={link} href="/games">find a game by username</Link>. Other free tools are listed in our guide to the{" "}
        <Link className={link} href={GUIDES.limit.path}>Chess.com game review limit</Link>.
      </p>
    </Article>
  );
}
