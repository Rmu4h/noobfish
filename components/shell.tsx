import Link from "next/link";
import { Fish } from "./fish";
import { Icon } from "./icons";
import { SITE } from "@/lib/site";

const wrap = "mx-auto w-full px-(--gutter)";
const item =
  "flex min-h-11 items-center gap-2.5 rounded-lg px-1.5 text-[15px] font-semibold whitespace-nowrap text-on no-underline hover:bg-ink/10 wide:min-h-10 wide:justify-center wide:px-2 full:justify-start";
const label = "wide:max-full:hidden";
const small = "flex min-h-11 items-center underline hover:decoration-2";

/** Side menu on wide screens, icons alone where space is short, a bar on top of phones. */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col wide:flex-row">
      <nav
        aria-label="Main"
        className="flex min-h-[58px] items-center px-2 wide:sticky wide:top-0 wide:h-screen wide:w-15 full:w-39 wide:flex-none wide:flex-col wide:items-stretch wide:overflow-y-auto wide:bg-ink/5 wide:py-3.5"
      >
        <Link href="/" aria-label="NoobFish home" className="mr-auto flex min-h-11 items-center gap-2 rounded-lg text-on no-underline wide:mr-0 wide:mb-2 wide:justify-center wide:px-1 full:justify-start">
          <Fish width={38} />
          <span className={`font-display text-[18px] font-extrabold tracking-[-0.03em] ${label}`}>NoobFish</span>
        </Link>
        <Link href="/" aria-label="New review" title="New review" className={item}>
          <span className="hidden wide:block"><Icon name="review" size={24} /></span>
          <span className={label}>New review</span>
        </Link>
        <Link href="/games" aria-label="Find games" title="Find games" className={item}>
          <span className="hidden wide:block"><Icon name="find" size={24} /></span>
          <span className={label}>Find games</span>
        </Link>
        {SITE.donateUrl && (
          <a href={SITE.donateUrl} aria-label="Buy a coffee" title="Buy a coffee" className={`${item} hidden wide:flex`}>
            <Icon name="cup" size={24} />
            <span className={label}>Buy a coffee</span>
          </a>
        )}
        <span className="hidden flex-1 wide:block" />
        <Link href="/learn" className={`${item} hidden text-on-muted full:flex`}>Guides</Link>
        <Link href="/privacy" className={`${item} hidden text-on-muted full:flex`}>Privacy</Link>
        <Link href="/licenses" className={`${item} hidden text-on-muted full:flex`}>Licenses</Link>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col wide:pt-3.5">
        <main className={`${wrap} flex-1`}>{children}</main>
        <footer className={`${wrap} flex flex-wrap items-center gap-x-5.5 pt-5 pb-4.5 text-[15px] text-on-muted`}>
          <span className="mr-auto">Not affiliated with Chess.com or Stockfish.</span>
          {SITE.donateUrl && <a href={SITE.donateUrl} className={`${small} wide:hidden`}>Buy a coffee</a>}
          <Link href="/learn" className={`${small} full:hidden`}>Guides</Link>
          <Link href="/privacy" className={`${small} full:hidden`}>Privacy</Link>
          <Link href="/licenses" className={`${small} full:hidden`}>Licenses</Link>
        </footer>
      </div>
    </div>
  );
}
