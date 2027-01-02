import type { Metadata } from "next";
import Link from "next/link";
import { Board } from "@/components/board";
import { FishSays } from "@/components/fish";
import { LinkForm } from "@/components/forms";
import { MoveTypeIcon } from "@/components/icons";
import { RULES } from "@/lib/analysis/rules";
import { ARROW } from "@/lib/arrow";
import { GUIDES } from "@/lib/guides";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Tells search engines what to call the site. Constant text, so nothing here needs escaping. */
const SITE_NAME = JSON.stringify({ "@context": "https://schema.org", "@type": "WebSite", name: "NoobFish", url: `${SITE.url}/` });

const STEPS = [
  ["Paste your game link", "Copy it from any finished game on Chess.com, or find the game by username."],
  ["Let the engine check every move", "Stockfish runs right in your browser. There is nothing to install."],
  ["See what mattered", "Step through the game. Bad moves are marked and explained, with the better move shown on the board."],
];

const QUESTIONS = [
  ["Is the game review really free?", "Yes. There is no daily limit and no account. Your own device does the analysis, so you can review as many games as you like."],
  ["Do I need a paid Chess.com membership?", "No. NoobFish reads public games, so a free Chess.com account is enough."],
  [
    "What counts as a blunder?",
    `A move that lowers your winning chance by ${RULES.blunder} percentage points or more. If you only give back a chance your opponent had just handed you, we call it a missed chance instead.`,
  ],
  [
    "Why can the result differ from other sites?",
    "Sites set different limits for a blunder or a brilliant move and give the engine different amounts of time. NoobFish checks every move, then looks deeper at the key moments.",
  ],
  ["Can I review Lichess games or a PGN file?", "Not yet. NoobFish works with finished standard chess games from Chess.com."],
];

/** Position from an invented example game, checked with the site's own analysis. */
const EXAMPLE = "1r1q1rk1/2p2p1p/2pb2p1/4p2P/p1NnP3/P2P1Q2/1PP2PP1/R1B1K2R w KQ - 1 18";

export default function Home() {
  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="flex flex-col gap-7 pt-4 pb-10 wide:flex-row wide:items-center wide:gap-14 wide:pt-6.5">
        <div className="flex min-w-0 flex-col gap-4.5 wide:flex-1">
          <h1 className="text-[clamp(38px,4.1vw,58px)] leading-[1.04] tracking-[-0.04em] text-balance">
            Review any Chess.com game for free
          </h1>
          <p className="text-[19px] text-pretty text-on-muted">
            A free chess game review that shows your blunders, the chances you missed, and why they mattered. No limits, no login.
          </p>
          <div className="mt-1.5 flex flex-col gap-2.5">
            <LinkForm />
            <Link href="/games" className="flex min-h-11 items-center self-start underline hover:decoration-2">
              Find your game by username
            </Link>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4.5 wide:flex-1">
          <Board
            fen={EXAMPLE}
            arrows={[
              { uci: "f3d1", color: ARROW.best },
              { uci: "f3g3", color: "var(--color-blunder)", dashed: true },
            ]}
            label="Example review: White played queen g3, the best move was queen d1"
          />
          <FishSays mood="oops" size={88}>
            <div className="flex items-center gap-1.5 font-bold text-blunder">
              <MoveTypeIcon type="blunder" size={20} />
              You played Qg3
            </div>
            <p className="mt-0.5">…Nxc2+ attacks your king and rook at once. Qd1 keeps c2 covered.</p>
          </FishSays>
        </div>
      </div>
      <section className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3.5 rounded-[14px] bg-soft p-6.5">
        <div className="flex-[1_1_260px]">
          <h2 className="text-2xl leading-tight">Or just change the address</h2>
          <p className="mt-1 text-muted">Replace chess.com with noobfish.com in your game link.</p>
        </div>
        <div className="min-w-0 flex-[1_1_290px] text-[clamp(16px,1.7vw,21px)] leading-[1.9] font-medium">
          <div className="text-muted"><s>chess.com</s>/game/live/1234567890</div>
          <div><span className="-ml-1.5 rounded-[5px] bg-gold px-1.5 py-0.5">noobfish.com</span>/game/live/1234567890</div>
        </div>
      </section>
      <section className="pt-12">
        <h2 className="text-2xl leading-tight">How it works</h2>
        <ol className="mt-5 grid gap-x-10 gap-y-6 wide:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3.5">
              <span aria-hidden className="flex size-8 flex-none items-center justify-center rounded-full bg-gold font-bold">{i + 1}</span>
              <div>
                <h3 className="text-lg leading-8 font-bold">{title}</h3>
                <p className="text-pretty text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="pt-12 pb-6">
        <h2 className="text-2xl leading-tight">Questions</h2>
        <div className="mt-5 grid gap-x-10 gap-y-6 wide:grid-cols-2">
          {QUESTIONS.map(([question, answer]) => (
            <div key={question}>
              <h3 className="text-lg leading-snug font-bold">{question}</h3>
              <p className="mt-1 text-pretty text-muted">{answer}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="pt-6 pb-6">
        <h2 className="text-2xl leading-tight">Guides</h2>
        <ul className="mt-4 flex flex-col gap-1">
          {Object.values(GUIDES).map((g) => (
            <li key={g.path}>
              <Link href={g.path} className="flex min-h-11 items-center self-start underline hover:decoration-2">{g.title}</Link>
            </li>
          ))}
        </ul>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_NAME }} />
    </div>
  );
}
