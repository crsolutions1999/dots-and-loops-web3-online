// The computer player (a JavaScript copy of the old predict.py).
// Each board size has its own trained tree.
import model10 from "./model10.json";
import model5 from "./model5.json";
import { sides } from "./engine";

export const COMPUTER_SIZE = 10;

// How often the computer plays a random line: 0 = strongest, 1 = completely random
export const LEVELS = { easy: 1.0, medium: 0.5, hard: 0.2, too_hard: 0.0 };

const MODELS = { 5: model5, 10: model10 };

// The boxes of each board size, and which boxes each line touches
const BOARDS = Object.fromEntries(Object.keys(MODELS).map((size) => {
  const n = Number(size);
  const boxes = Array.from({ length: (n - 1) ** 2 }, (_, box) => sides(n, box));
  const touch = Array.from({ length: 2 * n * (n - 1) }, (_, i) => boxes.flatMap((box, k) => (box.includes(i) ? [k] : [])));
  return [n, { boxes, touch }];
}));

// Walk the decision tree from the top to a leaf
export function predict(model, row) {
  let node = 0;
  while (model.left[node] !== -1) {
    node = row[model.feature[node]] <= model.threshold[node] ? model.left[node] : model.right[node];
  }
  return model.value[node];
}

export function computerMove(game, level = "hard", mark = "o") {
  const { boxes: BOXES, touch: TOUCH } = BOARDS[game.size];
  const board = game.board.map((m) => (m ? 1 : 0));
  const count = BOXES.map((box) => box.reduce((sum, i) => sum + board[i], 0));
  const free = board.flatMap((drawn, i) => (drawn ? [] : [i]));
  const finishing = free.filter((i) => TOUCH[i].some((n) => count[n] === 3));

  // Sometimes play a random line so you can win, but always claim an open box
  if (!finishing.length && Math.random() < LEVELS[level]) {
    return free[Math.floor(Math.random() * free.length)];
  }

  // Finish a box, otherwise do not give one away
  const safe = free.filter((i) => TOUCH[i].every((n) => count[n] !== 2));
  const choices = finishing.length ? finishing : safe.length ? safe : free;

  const mine = game.boxes.filter((b) => b === mark).length;
  const theirs = game.boxes.filter((b) => b && b !== mark).length;

  let best = choices[0], bestValue = -Infinity;
  for (const i of choices) {
    const after = board.slice();
    after[i] = 1;
    const sidesNow = [0, 0, 0, 0, 0];
    let gained = 0;
    BOXES.forEach((box, n) => {
      const total = count[n] + (TOUCH[i].includes(n) ? 1 : 0);
      sidesNow[total]++;
      if (count[n] === 3 && total === 4) gained++;
    });
    const value = predict(MODELS[game.size], [...after, ...sidesNow.slice(0, 4), mine + gained, theirs]);
    if (value > bestValue) { best = i; bestValue = value; }
  }
  return best;
}
