import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/games", "/learn", ...Object.values(GUIDES).map((g) => g.path), "/privacy", "/licenses"].map((path) => ({ url: SITE.url + path }));
}
