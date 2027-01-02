import { Chess } from "chess.js";
import { useMemo, useState, type PointerEvent } from "react";

/** How far a piece must be pulled before it counts as a drag and not a tap, in hundredths of a square. */
const DRAG_FROM = 15;

type Press = {
  square: string;
  /** The square was already picked, so a tap puts the piece down again. */
  again: boolean;
  /** Where the pointer is, in hundredths of a square from the corner of the board. */
  x: number;
  y: number;
  startX: number;
  startY: number;
  dragging: boolean;
};

/**
 * Lets the visitor move the pieces of the side to move: by dragging, or by tapping a piece and then a square.
 * The picked piece belongs to one position and is dropped with it.
 */
export function useMoves(fen: string, squareAt: (e: PointerEvent<HTMLElement>) => string | null, onMove?: (uci: string) => void, onHold?: (on: boolean) => void) {
  const [state, setState] = useState<{ fen: string; from: string; promoteTo?: string } | null>(null);
  const [press, setPress] = useState<Press | null>(null);
  const on = !!onMove;
  const legal = useMemo(() => (on ? new Chess(fen).moves({ verbose: true }) : []), [fen, on]);
  const picked = state?.fen === fen ? state : null;
  const targets = picked ? legal.filter((m) => m.from === picked.from) : [];
  const movable = new Set<string>(legal.map((m) => m.from));

  const pick = (from: string | null, promoteTo?: string) => {
    setState(from ? { fen, from, promoteTo } : null);
    onHold?.(!!from);
  };
  const play = (to: string) => {
    const move = targets.find((m) => m.to === to);
    if (!picked || !move) return false;
    if (move.promotion) pick(picked.from, to);
    else {
      pick(null);
      onMove?.(picked.from + to);
    }
    return true;
  };
  const point = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - box.left) / box.width) * 800, y: ((e.clientY - box.top) / box.height) * 800 };
  };

  return {
    movable,
    from: picked?.from ?? null,
    targets: picked?.promoteTo ? [] : [...new Set(targets.map((m) => m.to as string))],
    /** The pawn waiting for the visitor to choose what it becomes. */
    promotion: picked?.promoteTo
      ? { to: picked.promoteTo, choose: (piece: string) => { pick(null); onMove?.(picked.from + picked.promoteTo + piece); } }
      : null,
    /** The dragged piece follows the pointer with its center. */
    drag: press?.dragging && picked ? { square: press.square, x: press.x - 50, y: press.y - 50 } : null,
    handlers: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        // Control and a click is the right button on a Mac, which draws arrows.
        if (!on || !e.isPrimary || e.button !== 0 || e.ctrlKey) return;
        const square = squareAt(e);
        if (!square) return;
        const at = point(e);
        setPress({ square, again: picked?.from === square, ...at, startX: at.x, startY: at.y, dragging: false });
        if (!movable.has(square)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pick(square);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        if (!press || press.square !== picked?.from) return;
        const at = point(e);
        setPress({ ...press, ...at, dragging: press.dragging || Math.hypot(at.x - press.startX, at.y - press.startY) > DRAG_FROM });
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => {
        if (!press) return;
        setPress(null);
        const square = squareAt(e);
        if (press.dragging) {
          // A piece dropped on a wrong square goes back and stays picked.
          if (square) play(square);
          return;
        }
        if (square !== press.square) return;
        if (press.again) pick(null);
        else if (!movable.has(square) && !play(square) && picked) pick(null);
      },
      onPointerCancel: () => setPress(null),
    },
  };
}
