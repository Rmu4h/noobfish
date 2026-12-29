import type { Metadata } from "next";
import { Page } from "@/components/layout";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What NoobFish stores and where your games are read from.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <Page>
      <article className="flex flex-col gap-4 [&_h2]:mt-2 [&_h2]:text-xl">
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.03em]">Privacy</h1>
        <p>NoobFish has no accounts and no database of its own. Your games are analyzed on your device.</p>
        <h2>What stays in your browser</h2>
        <p>
          The last Chess.com username you typed or picked, the games you opened, and their reviews. This makes a review open
          instantly the next time. Clearing this site’s data in your browser deletes all of it.
        </p>
        <h2>What leaves your browser</h2>
        <p>
          When you open a game link, our server asks Chess.com who played that game. It sends only the game’s number,
          nothing about you, and we don’t keep a list of the games people open. Your browser then asks Chess.com’s
          public API for that player’s public games. Chess.com receives the username and your IP address, as with any
          visit to their site.
        </p>
        <p>
          The site is hosted by Cloudflare, which processes technical data such as IP addresses to deliver pages and
          block abuse.
        </p>
        <h2>Ads and analytics</h2>
        <p>
          Cloudflare Web Analytics counts page views and measures loading speed. It does not use cookies or follow you
          to other sites. There are no ads right now, and this page will change before that does.
        </p>
        <p className="text-muted">Last updated: December 29, 2026</p>
      </article>
    </Page>
  );
}
