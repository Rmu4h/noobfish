import type { Metadata } from "next";
import Link from "next/link";
import { Article } from "@/components/article";
import { ExampleBoard } from "@/components/example-board";
import { RULES } from "@/lib/analysis/rules";
import { MISS_EXAMPLES, readExample } from "@/lib/examples";
import { GUIDES } from "@/lib/guides";

const info = GUIDES.miss;

export const metadata: Metadata = {
  title: "What is a miss in chess? Miss vs blunder",
  description: info.description,
  alternates: { canonical: info.path },
};

const link = "underline hover:decoration-2";
const cell = "border-b border-line py-3 pr-4 align-top";

export default function Miss() {
  const { queen, endgame, mate } = MISS_EXAMPLES;
  return (
    <Article info={info} cta="Find the chances you missed">
      <p>
        <strong>A miss is a move that lets your opponent’s mistake go unpunished.</strong> They slipped, you had a strong
        reply, and you played something else. Your position is often about as good as it was before their mistake, which
        is why a miss is easy to overlook.
      </p>
      <p>
        Chess.com’s game review uses Miss as a label of its own. Their{" "}
        <a className={link} href="https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-and-more">help page</a>{" "}
        describes it as failing to use an opponent’s mistake and losing the chance to get a winning position. NoobFish has
        its own version and calls it a <strong>missed chance</strong>.
      </p>

      <h2>Example 1: the queen nobody took</h2>
      <p>
        Black has just moved the knight from e4 back to f6. That opened the e-file between White’s queen and Black’s king,
        with only White’s own knight in the way. Nc6+ moves the knight with check from the queen, and the knight attacks
        Black’s queen at the same time. White didn’t see it and played d4.
      </p>
      <ExampleBoard example={readExample(queen)} label="White queen on e2, white knight on e5, black king on e8 and black queen on d8. White can play knight to c6 with check." />
      <p>
        White’s winning chance was {queen.wins[0]}% before Black’s mistake, {queen.wins[1]}% after it, and {queen.wins[2]}%
        after d4. White lost no pieces. The chance to win a queen for a knight is simply gone.
      </p>

      <h2>Example 2: the pawn that moved too soon</h2>
      <p>
        Misses happen in simple endgames too. Black’s king should have gone to e8, which holds the draw. It went to d8, and
        now White wins by bringing the king forward first. White pushed the pawn instead, and Black just takes it.
      </p>
      <ExampleBoard example={readExample(endgame)} label="White king on e5, white pawn on e6, black king on d8. White can win with king to d6." />
      <p>The game was a draw before Black’s mistake and is a draw again after e7+. One move in between, it was a win.</p>

      <h2>Example 3: when a missed chance is a blunder</h2>
      <p>
        Black attacked the queen on h5 and forgot about f7. Qxf7 is checkmate. White played Nc3, so the mate is missed, and
        Black takes the queen for free.
      </p>
      <ExampleBoard example={readExample(mate)} label="White queen on h5 and white bishop on c4 both aim at the pawn on f7. White can checkmate by taking it with the queen." />
      <p>
        NoobFish calls this a blunder. White didn’t only waste Black’s gift: the winning chance fell from {mate.wins[0]}%
        before Black’s mistake to {mate.wins[2]}% after Nc3.
      </p>

      <h2>Miss vs blunder vs mistake</h2>
      <p>These are the limits NoobFish uses. All of them count your winning chance in percentage points.</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-base">
          <thead>
            <tr>
              <th className={cell}>Label</th>
              <th className={cell}>What happened</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th className={`${cell} text-missed`}>Missed chance</th>
              <td className={cell}>
                Your opponent’s last move gave you {RULES.missedGift} points or more, and your reply lost at least {RULES.blunder}.
                You are still less than {RULES.blunder} points below where you stood before their mistake.
              </td>
            </tr>
            <tr>
              <th className={`${cell} text-blunder`}>Blunder</th>
              <td className={cell}>Your move lost {RULES.blunder} points or more, and it doesn’t count as a missed chance.</td>
            </tr>
            <tr>
              <th className={`${cell} text-mistake`}>Mistake</th>
              <td className={cell}>Your move lost between {RULES.mistake} and {RULES.blunder} points.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Other sites draw the lines elsewhere. On Chess.com, what counts as a winning position depends on your rating, so
        the same move can get a different label there.
      </p>

      <h2>How to miss less</h2>
      <p>In all three examples, White carried on without asking what Black’s last move had changed or failed to stop. Before you play your own plan:</p>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        <li><strong>Look at the piece that moved.</strong> What did it protect or block a moment ago? Did it stop your threat?</li>
        <li><strong>Check every check and capture.</strong> Nc6+ and Qxf7# were both on that short list.</li>
        <li><strong>Don’t rush when you are winning.</strong> In the endgame above, the pawn could wait one move and the king couldn’t.</li>
      </ol>
      <p>
        Then go through your own games. You can <Link className={link} href="/games">find them by username</Link>, and every
        missed chance comes with the move you could have played.
      </p>
    </Article>
  );
}
