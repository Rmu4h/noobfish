import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Static export for Cloudflare. Game ids are unknown at build time, so every
  // /game/* address is served by the single /game page: public/_redirects does
  // that in production, the rewrite below does it in `next dev`.
  ...(isDev
    ? { rewrites: async () => [{ source: "/game/:path+", destination: "/game" }] }
    : { output: "export" as const }),
  images: { unoptimized: true },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
