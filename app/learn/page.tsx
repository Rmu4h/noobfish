import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/layout";
import { GUIDES } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Chess guides: blunders, misses and game review",
  description: "Short guides to reading a chess game review: what a blunder, a miss and a brilliant move are, and how to learn from your own games.",
  alternates: { canonical: "/learn" },
};

export default function Learn() {
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <h1 className="text-[clamp(32px,4vw,42px)] leading-[1.1] tracking-[-0.03em]">Chess guides</h1>
        <p className="text-[17px] leading-relaxed text-pretty">
          What the labels in a game review mean, and how to learn from your own games. Most guides have positions you can play
          through on the board.
        </p>
      </div>
      <ul className="flex flex-col">
        {Object.values(GUIDES).map((g) => (
          <li key={g.path} className="border-t border-line">
            <Link href={g.path} className="group block py-4 text-ink no-underline">
              <h2 className="text-xl leading-snug underline group-hover:decoration-2">{g.title}</h2>
              <p className="mt-1 text-pretty text-muted">{g.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
