// Previous games: pick one, then step through it on the board
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Board from "./Board";
import { isOver, newGame, play, score } from "./engine";
import { deleteGame, loadGames } from "./savedGames";
import { Button, s } from "./ui";

const NAMES = { computer: "Computer", local: "This phone", wifi: "Wi-Fi", online: "Online" };
const replay = (size, moves) => moves.reduce(play, newGame(size));

export default function History({ onContinue }) {
  const [games, setGames] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [step, setStep] = useState(0);
  useEffect(() => { loadGames().then(setGames); }, []);

  if (!games) return <Text style={s.text}>Loading…</Text>;

  if (!chosen) {
    if (!games.length) return <Text style={s.text}>No saved games yet.</Text>;
    return games.map((entry) => {
      const game = replay(entry.size, entry.moves);
      return (
        <Pressable key={entry.id} accessibilityRole="button" style={s.item}
          onPress={() => { setChosen(entry); setStep(entry.moves.length); }}>
          <View>
            <Text style={s.text}>{NAMES[entry.mode]}, {entry.size} x {entry.size}</Text>
            <Text style={s.text}>{new Date(entry.id).toLocaleString()}</Text>
          </View>
          <Text style={s.text}>x {score(game, "x")} : {score(game, "o")} o{isOver(game) ? "" : " (unfinished)"}</Text>
        </Pressable>
      );
    });
  }

  const total = chosen.moves.length;
  const game = replay(chosen.size, chosen.moves.slice(0, step));
  const canContinue = (chosen.mode === "local" || chosen.mode === "computer") && !isOver(replay(chosen.size, chosen.moves));

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.heading}>Move {step} of {total}</Text>
      <Text style={s.text}>x: {score(game, "x")} boxes, o: {score(game, "o")} boxes</Text>
      <Board key={step} size={chosen.size} board={game.board} boxes={game.boxes} disabled
        latest={new Set(step ? [chosen.moves[step - 1]] : [])} onLine={() => {}} />
      <View style={s.row}>
        <Button title="Start" plain onPress={() => setStep(0)} />
        <Button title="Back" onPress={() => setStep(Math.max(0, step - 1))} />
        <Button title="Next" onPress={() => setStep(Math.min(total, step + 1))} />
        <Button title="End" plain onPress={() => setStep(total)} />
      </View>
      {canContinue && <Button title="Continue playing" onPress={() => onContinue(chosen)} />}
      <Button title="Delete this game" plain onPress={async () => {
        await deleteGame(chosen.id);
        setGames(await loadGames());
        setChosen(null);
      }} />
      <Button title="All games" plain onPress={() => setChosen(null)} />
    </View>
  );
}
