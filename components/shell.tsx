import Link from "next/link";
import { Fish } from "./fish";
import { Icon } from "./icons";
import { SITE } from "@/lib/site";

const item = "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-ink no-underline hover:bg-raise";
const small = "flex min-h-11 items-center text-link underline hover:text-ink";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col wide:flex-row">
      <nav
        aria-label="Main"
        className="flex items-center gap-1 bg-side p-2 wide:sticky wide:top-0 wide:h-screen wide:w-46 wide:flex-none wide:flex-col wide:items-stretch wide:px-3 wide:py-4"
      >
        <Link href="/" aria-label="NoobFish home" className={`${item} gap-2 px-1 wide:mb-3.5`}>
          <Fish width={42} />
          <span className="font-display text-[19px] font-extrabold tracking-[-0.03em]">NoobFish</span>
        </Link>
        <Link href="/" className={`${item} ml-auto wide:ml-0`}>
          <Icon name="review" />
          New review
        </Link>
        <Link href="/games" className={`${item} hidden wide:flex`}>
          <Icon name="find" />
          Find games
        </Link>
        <span className="hidden flex-1 wide:block" />
        {SITE.donateUrl && (
          <a href={SITE.donateUrl} className={`${item} hidden wide:flex`}>
            <Icon name="cup" />
            Buy a coffee
          </a>
        )}
        <Link href="/privacy" className={`${item} hidden text-muted wide:flex`}>
          Privacy
        </Link>
        <Link href="/licenses" className={`${item} hidden text-muted wide:flex`}>
          Licenses
        </Link>
      </nav>
      <div className="flex min-w-0 flex-1 flex-col px-[clamp(10px,2vw,28px)] pt-3.5">
        <main className="flex-1">{children}</main>
        <footer className="mx-auto w-full max-w-[1190px] pt-3.5 pb-5 text-[15px] text-muted">
          Not affiliated with Chess.com or Stockfish.
          <div className="flex flex-wrap gap-x-4.5 wide:hidden">
            <Link href="/games" className={small}>
              Find games
            </Link>
            {SITE.donateUrl && (
              <a href={SITE.donateUrl} className={small}>
                Buy a coffee
              </a>
            )}
            <Link href="/privacy" className={small}>
              Privacy
            </Link>
            <Link href="/licenses" className={small}>
              Licenses
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
