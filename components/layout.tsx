import { cn } from "@/lib/utils";

/** Board on the left, panel on the right; stacked on phones. */
export function Stage({ board, panel, panelFirst }: { board: React.ReactNode; panel: React.ReactNode; panelFirst?: boolean }) {
  return (
    <div className="mx-auto flex max-w-[1190px] flex-col gap-3.5 wide:flex-row wide:items-stretch wide:gap-7">
      <div className={cn("flex min-w-0 flex-col gap-1 wide:max-w-[690px] wide:flex-[1_1_640px]", panelFirst && "justify-center")}>{board}</div>
      <div className={cn("flex min-w-0 wide:max-w-[470px] wide:flex-[1_1_400px]", panelFirst && "-order-1 wide:order-none")}>
        {panel}
      </div>
    </div>
  );
}

export function Panel({ head, children, foot }: { head: React.ReactNode; children: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <section className="flex w-full flex-col rounded-xl bg-surface">
      <div className="flex min-h-[54px] items-center justify-center gap-2.5 rounded-t-xl bg-side px-3 font-display text-[17px] font-extrabold">
        {head}
      </div>
      <div className="flex flex-1 flex-col gap-3.5 p-4.5">{children}</div>
      {foot && <div className="sticky bottom-0 z-10 flex gap-2.5 rounded-b-xl bg-side px-4.5 pt-3.5 pb-4.5">{foot}</div>}
    </section>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex w-full max-w-[820px] flex-col gap-5.5 pt-3.5">{children}</div>;
}

export function Card({ children }: { children: React.ReactNode }) {
  return <section className="flex flex-col gap-4.5 rounded-xl bg-surface p-5 wide:p-6">{children}</section>;
}
