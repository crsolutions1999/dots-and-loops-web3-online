// The game rules. Works for any board size (dots per side).
// Horizontal lines come first, then vertical ones.

export const lineCount = (size) => 2 * size * (size - 1);

// The four lines around one box
export function sides(size, box) {
  const b = size - 1, h = size * b;
  const r = Math.floor(box / b), c = box % b;
  return [r * b + c, (r + 1) * b + c, h + r * size + c, h + r * size + c + 1];
}

export function newGame(size) {
  return {
    size,
    board: Array(lineCount(size)).fill(""), // "", "x" or "o"
    boxes: Array((size - 1) ** 2).fill(""), // "" or the owner
    turn: "x",
    moves: [], // lines in the order drawn
  };
}

export const isOver = (game) => game.board.every(Boolean);

export const score = (game, mark) => game.boxes.filter((b) => b === mark).length;

// Returns the game after the current player draws a line.
// Completing a box earns another turn.
export function play(game, line) {
  if (game.board[line] !== "") return game;
  const mark = game.turn;
  const board = game.board.slice();
  board[line] = mark;
  const boxes = game.boxes.slice();
  let completed = false;
  for (let box = 0; box < boxes.length; box++) {
    if (!boxes[box] && sides(game.size, box).every((i) => board[i])) {
      boxes[box] = mark;
      completed = true;
    }
  }
  return { ...game, moves: [...game.moves, line], board, boxes, turn: completed ? mark : mark === "x" ? "o" : "x" };
}
