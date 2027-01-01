import Link from "next/link";
import { ARROW, Board } from "@/components/board";
import { FishSays } from "@/components/fish";
import { LinkForm } from "@/components/forms";
import { MoveTypeIcon } from "@/components/icons";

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
            See your blunders, the chances you missed, and why they mattered. No limits, no login.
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
    </div>
  );
}
