import type { Color } from "chess.js";

/** NoobFish's own small piece shapes for the move list: outline, then details drawn on the solid version. */
const SHAPES: Record<string, [string, string?]> = {
  R: ["M27 18h11v8h7v-8h10v8h7v-8h11v20l-8 6v25l6 10h5v9H24v-9h5l6-10V44l-8-6Z", "M35 44h30M35 69h30"],
  N: ["M30 88v-9h4c0-17 15-23 14-34-5 4-11 9-17 9-8 0-11-8-7-14l11-17V12l10 7c21 0 32 18 29 60h4v9Z", "M41 32v.1M60 32c5 9 6 20 5 34"],
  B: ["M50 10a6 6 0 0 1 4 10.500C66 30 73 45 61 58l4 11 5 10h4v9H26v-9h4l5-10 4-11C27 45 34 30 46 20.500A6 6 0 0 1 50 10Z", "M50 32v15M43 39h14M38 60h24"],
  Q: ["M22 27a5 5 0 1 1 4 1l11 16 4-22a5.500 5.500 0 1 1 7-1l2 0a5.500 5.500 0 1 1 9 1l4 22 11-16a5 5 0 1 1 4-1L67 65l4 14h4v9H25v-9h4l4-14Z", "M34 65h32"],
  K: ["M46 8h8v7h7v8h-7v7c6-4 24-3 24 11 0 11-9 17-12 24l4 14h5v9H25v-9h5l4-14c-3-7-12-13-12-24 0-14 18-15 24-11v-7h-7v-8h7Z", "M34 65h32M50 34v24"],
};

/** A move as a piece shape and a square. White pieces are outlined, Black pieces are solid. */
export function MoveText({ san, color, size = 20 }: { san: string; color: Color; size?: number }) {
  const shape = SHAPES[san[0]];
  if (!shape) return <span>{san}</span>;
  const [outline, details] = shape;
  return (
    <>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="block flex-none" strokeLinejoin="round" strokeLinecap="round">
        <path d={outline} fill={color === "w" ? "none" : "currentColor"} stroke="currentColor" strokeWidth={color === "w" ? 7 : 5} />
        {color === "b" && details && <path d={details} fill="none" stroke="#fff" strokeWidth="6" />}
      </svg>
      <span>{san.slice(1)}</span>
    </>
  );
}
