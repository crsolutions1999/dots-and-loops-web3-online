// The screen during a two-phone game (Wi-Fi and online)
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import Board from "./Board";
import { isOver, score } from "./engine";
import { useSaveGame } from "./savedGames";
import Result from "./Result";
import { Button, s } from "./ui";
import { useLatestLines } from "./useDrawDelays";

export default function Match({ mode, game, me, connected, waiting, error, onLine, onLeave, onRestart, onRetry }) {
  useSaveGame(game, mode);
  const latest = useLatestLines(game.board, me);
  const [round, setRound] = useState(0);
  const empty = game.board.every((m) => !m);
  const used = useRef(false);

  // Redraw from scratch when the host starts a new game
  useEffect(() => {
    if (empty && used.current) setRound((r) => r + 1);
    used.current = !empty;
  }, [empty]);

  const x = score(game, "x"), o = score(game, "o");
  const mine = me === "x" ? x : o, theirs = me === "x" ? o : x;

  function message() {
    if (isOver(game)) return mine === theirs ? "It’s a draw." : mine > theirs ? "You won!" : "You lost.";
    if (!connected) return waiting;
    return game.turn === me ? "Your turn." : "Waiting for the other player.";
  }

  const result = !isOver(game) || mine === theirs ? null : mine > theirs ? "win" : "lose";

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.text}>You are <Text style={me === "x" ? s.x : s.o}>{me}</Text></Text>
      <Text style={s.heading}>{message()}</Text>
      <Result result={result} />
      <Text style={s.text}>x: {x} boxes, o: {o} boxes</Text>
      <Board key={round} size={game.size} board={game.board} boxes={game.boxes} latest={latest} onLine={onLine}
        disabled={!connected || game.turn !== me} />
      {!!error && <Text style={s.error}>{error}</Text>}
      {onRestart && <Button title="New game" plain onPress={onRestart} />}
      {onRetry && !connected && <Button title="Reconnect" onPress={onRetry} />}
      <Button title="Leave" plain onPress={onLeave} />
    </View>
  );
}
