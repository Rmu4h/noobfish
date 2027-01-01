import Link from "next/link";
import { Fish } from "./fish";
import { Icon } from "./icons";
import { SITE } from "@/lib/site";

const wrap = "mx-auto w-full max-w-[1400px] px-[clamp(8px,2vw,32px)]";
const item = "flex min-h-11 items-center gap-2 rounded-[10px] px-1.5 text-[15px] font-semibold whitespace-nowrap text-on no-underline hover:underline wide:px-3 wide:text-base";
const small = "flex min-h-11 items-center underline hover:decoration-2";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className={wrap}>
        <nav aria-label="Main" className="flex min-h-[58px] items-center wide:min-h-[68px] wide:gap-2">
          <Link href="/" aria-label="NoobFish home" className="mr-auto flex min-h-11 items-center gap-2 text-on no-underline">
            <Fish width={46} />
            <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] wide:text-[21px]">NoobFish</span>
          </Link>
          {SITE.donateUrl && (
            <a href={SITE.donateUrl} className={`${item} hidden wide:flex`}>
              <Icon name="cup" />
              Buy a coffee
            </a>
          )}
          <Link href="/" className={item}>New review</Link>
          <Link href="/games" className={item}>Find games</Link>
        </nav>
      </header>
      <main className={`${wrap} flex-1`}>{children}</main>
      <footer className={`${wrap} flex flex-wrap items-center gap-x-5.5 pt-5 pb-4.5 text-[15px] text-on-muted`}>
        <span className="mr-auto">Not affiliated with Chess.com or Stockfish.</span>
        {SITE.donateUrl && <a href={SITE.donateUrl} className={`${small} wide:hidden`}>Buy a coffee</a>}
        <Link href="/privacy" className={small}>Privacy</Link>
        <Link href="/licenses" className={small}>Licenses</Link>
      </footer>
    </div>
  );
}
