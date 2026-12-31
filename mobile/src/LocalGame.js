// Offline play: against the computer, or two people sharing one phone.
import { useState } from "react";
import { Text, View } from "react-native";
import Board from "./Board";
import { computerMove } from "./computer";
import { useSaveGame } from "./savedGames";
import { isOver, newGame, play, score } from "./engine";
import Result from "./Result";
import { Button, s } from "./ui";

export default function LocalGame({ size, level, saved }) {
  const vsComputer = level !== undefined;
  const [round, setRound] = useState(0);
  const [state, setState] = useState(() => ({ game: (saved?.moves ?? []).reduce(play, newGame(size)), latest: new Set() }));
  const { game, latest } = state;
  useSaveGame(game, vsComputer ? "computer" : "local", level, saved);

  function onLine(line) {
    let next = play(game, line);
    if (!vsComputer) return setState({ game: next, latest: new Set([line]) });

    // The computer replies at once; the board animates its lines one by one
    const theirs = new Set();
    while (next.turn === "o" && !isOver(next)) {
      const move = computerMove(next, level);
      theirs.add(move);
      next = play(next, move);
    }
    // Keep the old highlight while you are still taking boxes
    setState({ game: next, latest: theirs.size ? theirs : latest });
  }

  function restart() {
    setState({ game: newGame(size), latest: new Set() });
    setRound(round + 1);
  }

  const x = score(game, "x"), o = score(game, "o");
  function message() {
    if (!isOver(game)) {
      if (vsComputer) return "Your turn.";
      return `Player ${game.turn}'s turn.`;
    }
    if (x === o) return "It’s a draw.";
    if (vsComputer) return x > o ? "You won!" : "You lost.";
    return `Player ${x > o ? "x" : "o"} wins!`;
  }

  // Against the computer: 😞 if you lose, 🎉 if you win. Two players on one phone: 🎉 for the winner.
  const result = !isOver(game) || x === o ? null : vsComputer ? (x > o ? "win" : "lose") : "win";

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.heading}>{message()}</Text>
      <Result result={result} />
      <Text style={s.text}>x: {x} boxes, o: {o} boxes</Text>
      <Board key={round} size={size} board={game.board} boxes={game.boxes} latest={latest} onLine={onLine} />
      <Button title="New game" plain onPress={restart} />
    </View>
  );
}
