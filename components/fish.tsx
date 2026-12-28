export type Mood = "calm" | "oops" | "missed" | "wow" | "think";

export function Fish({ mood = "calm", width }: { mood?: Mood; width: number }) {
  // eslint-disable-next-line @next/next/no-img-element -- static export, small SVG
  return <img src={`/fish/${mood}.svg`} alt="" width={width} height={Math.round((width * 2) / 3)} className="flex-none" />;
}

export function FishSays({ mood, size = 92, children }: { mood: Mood; size?: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3.5">
      <Fish mood={mood} width={size} />
      <div className="relative min-w-0 flex-1 rounded-xl bg-white px-4 py-3.5 text-navy">
        <span aria-hidden className="absolute top-1/2 -left-1.5 -mt-[7px] size-3.5 rotate-45 bg-white" />
        <div className="relative leading-[1.4]">{children}</div>
      </div>
    </div>
  );
}
