import type { ArticleInfo } from "@/components/article";

/** Every guide. The sitemap is built from this list. */
export const GUIDES = {
  miss: {
    path: "/learn/what-is-a-miss-in-chess",
    title: "What is a miss in chess?",
    description: "A miss is a move that lets your opponent’s mistake go unpunished. See how it differs from a blunder on three boards you can play through.",
    published: "2027-01-02",
  },
} satisfies Record<string, ArticleInfo>;
