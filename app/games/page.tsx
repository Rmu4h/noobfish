import type { Metadata } from "next";
import { GameList } from "@/components/game-list";
import { Page } from "@/components/layout";

export const metadata: Metadata = {
  title: "Find your Chess.com games",
  description: "Type a Chess.com username and pick a game to review for free. No login.",
  alternates: { canonical: "/games" },
};

export default function GamesPage() {
  return (
    <Page>
      <h1 className="text-[clamp(32px,4vw,38px)] leading-[1.1] tracking-[-0.03em]">Pick a game to review</h1>
      <GameList />
    </Page>
  );
}
