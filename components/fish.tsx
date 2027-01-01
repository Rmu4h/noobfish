import { cn } from "@/lib/utils";

export type Mood = "calm" | "oops" | "missed" | "wow" | "think";

export function Fish({ mood = "calm", width }: { mood?: Mood; width: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- static export, small SVG
  return <img src={`/fish/${mood}.svg`} alt="" width={width} height={Math.round((width * 2) / 3)} className="flex-none" />;
}

/** With `compact` the fish leaves when a wide window is too low for it. */
export function FishSays({ mood, size = 92, compact, children }: { mood: Mood; size?: number; compact?: boolean; children: React.ReactNode }) {
  const leaves = compact && "wide:[@media(max-height:800px)]:hidden";
  return (
    <div className="flex items-center gap-3.5">
      <div className={cn("flex-none", leaves)}>
        <Fish mood={mood} width={size} />
      </div>
      <div className="relative min-w-0 flex-1 rounded-xl bg-soft px-4 py-3.5 text-ink">
        <span aria-hidden className={cn("absolute top-1/2 -left-1.5 -mt-[7px] size-3.5 rotate-45 bg-soft", leaves)} />
        <div className="relative leading-[1.4]">{children}</div>
      </div>
    </div>
  );
}
