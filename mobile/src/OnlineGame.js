// Two phones anywhere with internet. One hosts and shares the room code.
import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import Match from "./Match";
import { hostGame, joinGame, newCode } from "./netgame";
import { Button, s } from "./ui";

export default function OnlineGame() {
  const [room, setRoom] = useState(null); // { code, host }
  const [size, setSize] = useState(5);
  const [code, setCode] = useState("");
  const typed = code.trim().toUpperCase();

  if (room) return <Room {...room} size={size} onLeave={() => setRoom(null)} />;

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.heading}>Phone 1: host</Text>
      <View style={s.row}>
        <Button title="5 x 5 dots" plain={size !== 5} onPress={() => setSize(5)} />
        <Button title="10 x 10 dots" plain={size !== 10} onPress={() => setSize(10)} />
      </View>
      <Button title="Host a game" onPress={() => setRoom({ code: newCode(), host: true })} />
      <Text style={s.heading}>Phone 2: join</Text>
      <TextInput style={s.input} placeholder="Room code" placeholderTextColor="#777" value={code}
        onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={8} />
      <Button title="Join game" onPress={() => typed.length === 8 && setRoom({ code: typed, host: false })} />
    </View>
  );
}

function Room({ code, host, size, onLeave }) {
  const net = useRef(null);
  const [{ game, connected }, setView] = useState({ game: null, connected: false });

  useEffect(() => {
    net.current = host ? hostGame(size, code, setView) : joinGame(code, setView);
    return () => net.current.close();
  }, []);

  if (!game) {
    return (
      <View style={{ gap: 12 }}>
        <Text style={s.text}>Joining room {code}… Check the code and your internet. The host must keep the game open.</Text>
        <Button title="Back" plain onPress={onLeave} />
      </View>
    );
  }

  return (
    <View style={{ gap: 12 }}>
      {host && <Text selectable style={s.heading}>Room code: {code}</Text>}
      <Match mode="online" key={game.size} game={game} me={host ? "x" : "o"} connected={connected}
        waiting={host ? "Waiting for the other player to join." : "Lost the host. Reconnecting…"}
        onLine={(line) => net.current.move(line)} onLeave={onLeave}
        onRestart={host ? () => net.current.restart() : undefined} />
    </View>
  );
}
