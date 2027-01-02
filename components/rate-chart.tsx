export type Rate = { name: string; part: number; whole: number };

export const count = (n: number) => n.toLocaleString("en-US");
export const percent = (part: number, whole: number) => Math.round((100 * part) / whole);

/** Bars of an article: how many of each group were missed. */
export function RateChart({ title, note, rows }: { title: string; note: string; rows: Rate[] }) {
  // The longest bar leaves room for its number.
  const scale = Math.max(...rows.map((r) => percent(r.part, r.whole))) * 1.28;
  return (
    <figure>
      <figcaption className="mb-3 text-base">
        <span className="font-semibold">{title}</span>
        <span className="block text-muted">{note}</span>
      </figcaption>
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.name} className="group relative flex items-center gap-3 py-1.5">
            <span className="w-24 flex-none text-[15px] leading-tight">{r.name}</span>
            <span className="flex flex-1 items-center gap-2">
              <span className="h-5 flex-none rounded-r-[4px] bg-missed group-hover:brightness-125" style={{ width: `${(percent(r.part, r.whole) / scale) * 100}%` }} />
              <span className="text-[15px] font-semibold tabular-nums">{percent(r.part, r.whole)}%</span>
            </span>
            <span aria-hidden className="pointer-events-none absolute top-full right-0 z-10 hidden rounded-lg border border-edge bg-white px-3 py-2 text-[15px] shadow-md group-hover:block">
              <strong>{count(r.part)}</strong> missed of {count(r.whole)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
