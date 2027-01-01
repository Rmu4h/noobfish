import { cn } from "@/lib/utils";

/**
 * Board on the left, panel on the right. The board fills the height of the window and the panel matches it,
 * scrolling inside. 92px are the two players and the space around, minus the chance bar. On phones they stack, and the board stays in view while the panel scrolls.
 */
export function Stage({ board, panel }: { board: React.ReactNode; panel: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 wide:flex-row wide:justify-center wide:gap-5 full:gap-7">
      <div className="contents min-w-0 flex-col gap-1 wide:flex wide:w-[max(460px,calc(100dvh-92px))]">{board}</div>
      <div className="flex min-w-0 wide:relative wide:w-[clamp(340px,27vw,440px)] wide:flex-none">{panel}</div>
    </div>
  );
}

const card = "rounded-[14px] border border-edge bg-white text-ink transition-[border-color] duration-350";

export function Panel({ tabs, children, foot, ...props }: React.ComponentProps<"section"> & { tabs?: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <section {...props} data-card className={cn(card, "flex w-full min-w-0 flex-col wide:absolute wide:inset-0")}>
      {tabs}
      {children}
      {foot && (
        <div className="sticky bottom-0 z-10 flex gap-2.5 rounded-b-[14px] bg-white px-3.5 pt-2 pb-3.5 wide:px-4 wide:pb-4">{foot}</div>
      )}
    </section>
  );
}

export function PanelBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-h-0 flex-1 flex-col gap-3.5 p-3.5 wide:overflow-y-auto wide:px-4 wide:py-4", className)} {...props} />;
}

export function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5.5 pt-3.5 wide:pt-6.5">{children}</div>;
}

export function Card({ children }: { children: React.ReactNode }) {
  return <section data-card className={cn(card, "flex flex-col gap-4.5 p-5 wide:p-6")}>{children}</section>;
}
