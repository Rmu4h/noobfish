import type { Color } from "chess.js";

/** The board's Cburnett shapes in one color: outline, then lines inside it. */
const SHAPES: Record<string, { body: string; lines: string }> = {
  Q: {
    body: "M9 26C17.5 24.5 30 24.5 36 26L38.5 13.5L31 25L30.7 10.9L25.5 24.5L22.5 10L19.5 24.5L14.3 10.9L14 25L6.5 13.5L9 26ZM9 26C9 28 10.5 28 11.5 30C12.5 31.5 12.5 31 12 33.5C10.5 34.5 11 36 11 36C9.5 37.5 11 38.5 11 38.5C17.5 39.5 27.5 39.5 34 38.5C34 38.5 35.5 37.5 34 36C34 36 34.5 34.5 33 33.5C32.5 31 32.5 31.5 33.5 30C34.5 28 36 28 36 26M4 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M20.5 8a2 2 0 1 0 4 0a2 2 0 1 0-4 0M29 9a2 2 0 1 0 4 0a2 2 0 1 0-4 0M37 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    lines: "M11.5 30C15 29 30 29 33.5 30M12 33.5C18 32.5 27 32.5 33 33.5",
  },
  K: {
    body: "M22.5 11.63V6M20 8H25M22.5 25C22.5 25 27 17.5 25.5 14.5C25.5 14.5 24.5 12 22.5 12C20.5 12 19.5 14.5 19.5 14.5C18 17.5 22.5 25 22.5 25M12.5 37C18 40.5 27 40.5 32.5 37V30C32.5 30 41.5 25.5 38.5 19.5C34.5 13 25 16 22.5 23.5V27V23.5C20 16 10.5 13 6.5 19.5C3.5 25.5 12.5 30 12.5 30V37",
    lines: "M12.5 30C18 27 27 27 32.5 30M12.5 33.5C18 30.5 27 30.5 32.5 33.5",
  },
  R: {
    body: "M9 39H36V36H9ZM12 36V32H33V36ZM11 14V9H15V11H20V9H25V11H30V9H34V14L31 17V29.5L32.5 32H12.5L14 29.5V17Z",
    lines: "M14 17H31M14 29.5H31",
  },
  B: {
    body: "M9 36C12.39 35.03 19.11 36.43 22.5 34C25.89 36.43 32.61 35.03 36 36C36 36 37.65 36.54 39 38C38.32 38.97 37.35 38.99 36 38.5C32.61 37.53 25.89 38.96 22.5 37.5C19.11 38.96 12.39 37.53 9 38.5C7.65 38.99 6.68 38.97 6 38C7.35 36.54 9 36 9 36ZM15 32C17.5 34.5 27.5 34.5 30 32C30.5 30.5 30 30 30 30C30 27.5 27.5 26 27.5 26C33 24.5 33.5 14.5 22.5 10.5C11.5 14.5 12 24.5 17.5 26C17.5 26 15 27.5 15 30C15 30 14.5 30.5 15 32ZM20 8a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0",
    lines: "M17.5 26H27.5M15 30H30M22.5 15.5V20.5M20 18H25",
  },
  N: {
    body: "M22 10C32.5 11 38.5 18 38 39H15C15 30 25 32.5 23 18M24 18C24.38 20.91 18.45 25.37 16 27C13 29 13.18 31.34 11 31C9.958 30.06 12.41 27.96 11 28C10 28 11.19 29.23 10 30C9 30 5.997 31 6 26C6 24 12 14 12 14C12 14 13.89 12.1 14 10.5C13.27 9.506 13.5 8.5 13.5 7.5C14.5 6.5 16.5 10 16.5 10H18.5C18.5 10 19.28 8.008 21 7C22 7 22 10 22 10",
    lines: "M9 25.5v.1M15 15.3l-.6 1",
  },
};

/** A move as a piece shape and a square. White pieces are outlined, Black pieces are solid. */
export function MoveText({ san, color, size = 24 }: { san: string; color: Color; size?: number }) {
  const shape = SHAPES[san[0]];
  if (!shape) return <span>{san}</span>;
  return (
    <>
      <svg viewBox="2 2 41 41" width={size} height={size} aria-hidden className="block flex-none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
        <path d={shape.body} fill={color === "w" ? "none" : "currentColor"} />
        <path d={shape.lines} fill="none" stroke={color === "w" ? undefined : "var(--piece-lines, #fff)"} />
      </svg>
      <span>{san.slice(1)}</span>
    </>
  );
}
