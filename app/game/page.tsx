import type { Metadata } from "next";
import { GameLoader } from "@/components/review/game-loader";

export const metadata: Metadata = { title: "Game review", robots: { index: false } };

export default function GamePage() {
  return <GameLoader />;
}
