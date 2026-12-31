import { useRef, useState } from "react";
import { sides } from "./engine";

export const DRAW_MS = 800; // time to draw one line; make it bigger to go slower

// Which lines appeared since this game was opened, and when each starts drawing.
// Several can arrive at once (yours, then the computer's), so they take turns.
export function useDrawDelays(board) {
  const [alreadyDrawn] = useState(() => new Set(board.flatMap((mark, i) => (mark ? [i] : []))));
  const delays = useRef({});

  board
    .map((mark, i) => ({ mark, i }))
    .filter(({ mark, i }) => mark && !alreadyDrawn.has(i) && !(i in delays.current))
    .sort((a, b) => b.mark.localeCompare(a.mark)) // "x" (you, against the computer) first
    .forEach(({ i }, turn) => { delays.current[i] = turn * DRAW_MS; });

  return delays.current;
}

// The other player's (or computer's) newest lines, so they can be highlighted.
// They stay highlighted until you draw your next line.
export function useLatestLines(board, myMark) {
  const seen = useRef(board);
  const latest = useRef(new Set());

  const added = board.flatMap((mark, i) => (mark && !seen.current[i] ? [i] : []));
  if (added.length) {
    const theirs = added.filter((i) => board[i] !== myMark);
    const iMoved = theirs.length < added.length;
    latest.current = new Set(iMoved ? theirs : [...latest.current, ...theirs]);
    seen.current = board;
  }
  return latest.current;
}

// A box's letter waits for its last new line. Returns undefined for old boxes.
export function boxDelay(delays, size, box) {
  const waits = sides(size, box).filter((i) => i in delays).map((i) => delays[i]);
  return waits.length ? Math.max(...waits) + DRAW_MS : undefined;
}
