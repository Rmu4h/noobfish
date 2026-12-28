import Link from "next/link";
import { BoardWithBar } from "@/components/board";
import { Fish, FishSays } from "@/components/fish";
import { LinkForm } from "@/components/forms";
import { Panel, Stage } from "@/components/layout";

/** Position from an invented example game, checked with the site's own analysis. */
const EXAMPLE = "1r1q1rk1/2p2p1p/2pb2p1/4p2P/p1NnP3/P2P1Q2/1PP2PP1/R1B1K2R w KQ - 1 18";

export default function Home() {
  return (
    <>
      <Stage
        panelFirst
        board={
          <BoardWithBar
            fen={EXAMPLE}
            win={69}
            arrows={[{ uci: "f3d1", kind: "best" }, { uci: "f3g3", kind: "played" }]}
            label="Example review: White played queen g3, the best move was queen d1"
          />
        }
        panel={
          <Panel head={<><Fish width={36} />Free game review</>}>
            <h1 className="mt-1.5 text-[clamp(34px,3.2vw,42px)] leading-[1.08] tracking-[-0.03em] text-balance">
              Review any Chess.com game for free
            </h1>
            <p className="text-lg text-pretty text-muted">
              See your blunders, the chances you missed, and why they mattered. No limits, no login.
            </p>
            <LinkForm />
            <Link href="/games" className="flex min-h-11 items-center justify-center text-link underline hover:text-ink">
              Find your game by username
            </Link>
            <div className="mt-auto">
              <FishSays mood="oops" size={84}>
                <strong className="font-semibold">You played Qg3</strong>
                <p className="mt-0.5">…Nxc2+ now attacks your king and rook at once. Qd1 keeps c2 covered.</p>
              </FishSays>
            </div>
          </Panel>
        }
      />
      <section className="mx-auto mt-7 flex max-w-[1190px] flex-wrap items-center justify-between gap-x-10 gap-y-3.5 rounded-xl bg-side p-6">
        <div className="flex-[1_1_260px]">
          <h2 className="text-2xl leading-tight">Or just change the address</h2>
          <p className="mt-1 text-muted">Replace chess.com with noobfish.com in your game link.</p>
        </div>
        <div className="min-w-0 flex-[1_1_290px] text-[clamp(16px,1.7vw,21px)] leading-[1.9] font-medium">
          <div className="text-muted"><s>chess.com</s>/game/live/1234567890</div>
          <div><span className="-ml-1.5 rounded-[5px] bg-gold px-1.5 py-0.5 text-navy">noobfish.com</span>/game/live/1234567890</div>
        </div>
      </section>
    </>
  );
}
