import Link from "next/link";
import { LinkForm } from "./forms";
import { Page } from "./layout";
import { GUIDES } from "@/lib/guides";
import { SITE } from "@/lib/site";

export type ArticleInfo = { path: string; title: string; description: string; /** YYYY-MM-DD */ published: string };

const date = (day: string) => new Date(day).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });

/** Frame of every guide: heading, text, and the tool itself at the end. */
export function Article({ info, cta, checked = "Example positions were checked with Stockfish 19.", children }: {
  info: ArticleInfo;
  cta: string;
  /** How the facts on the page were verified. */
  checked?: string;
  children: React.ReactNode;
}) {
  // Our own constants, so nothing here needs escaping.
  const data = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: info.title,
    description: info.description,
    datePublished: info.published,
    image: `${SITE.url}/opengraph-image.png`,
    mainEntityOfPage: SITE.url + info.path,
    author: { "@type": "Organization", name: "NoobFish", url: `${SITE.url}/` },
  });
  const others = Object.values(GUIDES).filter((g) => g.path !== info.path);
  return (
    <Page>
      <article className="flex flex-col gap-4 text-[17px] leading-relaxed text-pretty [&_h2]:mt-5 [&_h2]:text-2xl [&_h2]:leading-tight [&_figure]:my-1 [&_figure]:text-base [&_figure]:leading-normal">
        <h1 className="text-[clamp(32px,4vw,42px)] leading-[1.1] tracking-[-0.03em] text-balance">{info.title}</h1>
        {children}
        <p className="text-[15px] text-muted">Published {date(info.published)}. {checked}</p>
      </article>
      <section className="mt-4 rounded-[14px] bg-soft p-5 wide:p-6.5">
        <h2 className="mb-3 text-2xl leading-tight">{cta}</h2>
        <LinkForm inline />
      </section>
      <nav aria-label="More guides">
        <h2 className="text-xl"><Link href="/learn" className="text-ink no-underline hover:underline">More guides</Link></h2>
        <ul className="mt-1">
          {others.map((g) => (
            <li key={g.path}>
              <Link href={g.path} className="inline-flex min-h-11 items-center underline hover:decoration-2">{g.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />
    </Page>
  );
}
