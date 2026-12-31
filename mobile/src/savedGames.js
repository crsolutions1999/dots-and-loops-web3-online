// Saved games, kept on this phone. A game is its list of lines, in order.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef } from "react";

const KEY = "games";
const KEEP = 50;

export async function loadGames() {
  try { return JSON.parse(await AsyncStorage.getItem(KEY)) ?? []; } catch { return []; }
}

// Changes run one after another, so a quick move cannot overwrite a newer one
let queue = Promise.resolve();
function change(edit) {
  queue = queue.then(async () => AsyncStorage.setItem(KEY, JSON.stringify(edit(await loadGames())))).catch(() => {});
  return queue;
}

export const deleteGame = (id) => change((games) => games.filter((g) => g.id !== id));

// Saves the game after each move. "saved" is the game being continued, if any.
export function useSaveGame(game, mode, level, saved) {
  const id = useRef(saved?.id);
  useEffect(() => {
    if (!game.moves.length) { id.current = undefined; return; } // a new game gets a new entry
    if (!id.current) id.current = Date.now();
    const entry = { id: id.current, mode, level, size: game.size, moves: game.moves };
    change((games) => [entry, ...games.filter((g) => g.id !== entry.id)].slice(0, KEEP));
  }, [game.moves.length]);
}
