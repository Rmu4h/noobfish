import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { ExampleBoard } from "@/components/example-board";
import { RULES } from "@/lib/analysis/rules";
import { BRILLIANT_EXAMPLES, readExample } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.brilliant;

export const metadata: Metadata = {
  title: "What is a brilliant move in chess? 3 examples",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";

export default function Brilliant() {
  const { queen, guarded, winning } = BRILLIANT_EXAMPLES;
  return (
    <Article info={info} cta="Look for brilliant moves in your game">
      <p>
        <strong>A brilliant move is a sacrifice that works.</strong> You let your opponent take a piece, and your position is
        still as good as with any other move, or better. Giving up a piece is not enough. The next moves have to prove it.
      </p>

      <h2>Example 1: a queen for a checkmate</h2>
      <p>
        The bishop on g4 pins White’s knight to the queen. White moves the knight anyway and takes on e5. If Black takes the
        queen, it is checkmate in two. If Black takes the knight, White’s queen takes the bishop on g4, and White is a pawn
        up.
      </p>
      <ExampleBoard example={readExample(queen)} label="White knight on f3 takes the pawn on e5 and leaves the white queen on d1 open to the black bishop on g4." />
      <p>
        White’s winning chance after Nxe5 is {queen.wins[2]}%. Both replies had to work for White. Checking only the
        greedy one is how sacrifices go wrong.
      </p>

      <h2>Example 2: the same move, now a blunder</h2>
      <p>
        Here Black has brought a knight to c6 instead of playing the pawn to g6. The checkmate after …Bxd1 is still there, but Black
        doesn’t have to take the queen. The knight takes on e5 and guards the bishop on g4 at the same time. White has lost a
        knight for a pawn.
      </p>
      <ExampleBoard example={readExample(guarded)} label="Almost the same position, but with a black knight on c6 and the pawn still on g7. White knight on f3 takes the pawn on e5 and the black knight can take it back." />
      <p>
        The winning chance falls from {guarded.wins[1]}% to {guarded.wins[2]}%. A pattern you know from another game still needs
        a check on this board.
      </p>

      <h2>Example 3: a beautiful mate without the label</h2>
      <p>
        White puts the queen on g8, right next to the king. The rook has to take it, and Nf7 is checkmate because Black’s own
        pieces block every way out.
      </p>
      <ExampleBoard example={readExample(winning)} label="White queen on c4 goes to g8 with check, next to the black king on h8. White knight on h6 guards the queen." />
      <p>
        NoobFish marks it as the best move, not as brilliant. White had a forced checkmate, so the winning chance was{" "}
        {winning.wins[1]}% before the move. We use the label only below {RULES.brilliantMaxWinBefore}%. It is a rule about the
        label, not a judgment of the move.
      </p>

      <h2>When NoobFish calls a move brilliant</h2>
      <p>All of these must be true:</p>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        <li><strong>You offer a piece.</strong> Your opponent can win at least two pawns’ worth of material by taking it. Offering only a pawn doesn’t count.</li>
        <li><strong>It is the best move, or almost.</strong> It loses at most {RULES.brilliantSlack} percentage points of winning chance.</li>
        <li><strong>You are not worse afterwards.</strong> Your winning chance is at least {RULES.brilliantMinWinAfter}%.</li>
        <li><strong>You were not already winning easily.</strong> Your chance before the move was below {RULES.brilliantMaxWinBefore}%.</li>
        <li><strong>Nothing simpler was about as good.</strong> Every other move is more than {RULES.alternative} points worse.</li>
      </ul>

      <h2>Why Chess.com may disagree</h2>
      <p>
        Chess.com has its own rules. Its{" "}
        <a className={link} href="https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-and-more">help page</a>{" "}
        also describes a good piece sacrifice, but it is more generous to new players than to stronger ones. It also asks
        whether you would be completely winning without the move. In example 3 you wouldn’t be, so the label there may be
        different.
      </p>

      <h2>How to find more of them</h2>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        <li><strong>Start with forcing moves.</strong> Look at checks and captures, even those that seem to lose a piece.</li>
        <li><strong>Check every way to take, and the option not to.</strong> Your opponent will pick the reply you like least.</li>
        <li><strong>Count at the end of the line.</strong> You need a checkmate, more material back, or a clearly better position.</li>
      </ol>
      <p>
        Don’t play a sacrifice for the label. If it fails, it can be{" "}
        <Link className={link} href={GUIDES.blunder.path}>a blunder</Link>. And when your opponent’s sacrifice is wrong and you
        don’t punish it, that can be <Link className={link} href={GUIDES.miss.path}>a miss</Link>.
      </p>
    </Article>
  );
}
