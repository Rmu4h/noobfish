import type { ArticleInfo } from "@/components/article";

/** Every guide. The sitemap is built from this list. */
export const GUIDES = {
  miss: {
    path: "/learn/what-is-a-miss-in-chess",
    title: "What is a miss in chess?",
    description: "A miss is a move that lets your opponent’s mistake go unpunished. See how it differs from a blunder on three boards you can play through.",
    published: "2027-01-02",
  },
  blunder: {
    path: "/learn/why-is-my-move-a-blunder",
    title: "Why is my move a blunder?",
    description: "The reason is usually your opponent’s next move. Three blunders you can play through, and how to find the reason in your own games.",
    published: "2027-01-02",
  },
  limit: {
    path: "/learn/chess-com-game-review-limit",
    title: "How many free game reviews do you get on Chess.com?",
    description: "Free Chess.com accounts get one full game review a day. What still works after that, and three free ways to check the rest of your games.",
    published: "2027-01-02",
  },
  brilliant: {
    path: "/learn/brilliant-move-in-chess",
    title: "What is a brilliant move in chess?",
    description: "A brilliant move gives up a piece and still works. Play through a sacrifice that earns the label, one that fails, and one that misses out.",
    published: "2027-01-02",
  },
  review: {
    path: "/learn/how-to-review-your-chess-games",
    title: "How to review your chess games",
    description: "Five steps for reviewing a chess game for free, shown on one game with two turning points you can play through.",
    published: "2027-01-02",
  },
  method: {
    path: "/learn/how-noobfish-works",
    title: "How NoobFish reviews a game",
    description: "The engine settings, the winning chance formula and the limits behind every label, with the numbers the site uses.",
    published: "2027-01-02",
  },
  study: {
    path: "/learn/missed-chances-by-rating",
    title: "How often do chess players miss a chance?",
    description: "We checked 389,683 big mistakes in Lichess games. Opponents failed to punish one in three. See the rate for your rating.",
    published: "2027-01-02",
  },
  mates: {
    path: "/learn/missed-mate-in-one",
    title: "How often do chess players miss a mate in one?",
    description: "We found 37,605 mates in one in Lichess games. Players missed 32% of them. See the rate for your rating, and try three that strong players missed.",
    published: "2027-01-02",
  },
} satisfies Record<string, ArticleInfo>;
