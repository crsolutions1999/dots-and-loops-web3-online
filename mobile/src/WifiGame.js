// Two phones on the same Wi-Fi or hotspot. The host phone holds the game;
// the other phone sends its moves and receives the list of all moves.
import * as Network from "expo-network";
import { useEffect, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import TcpSocket from "react-native-tcp-socket";
import { newGame, play } from "./engine";
import { Button, s } from "./ui";
import Match from "./Match";
import { startServer } from "./wsServer";

const PORT = 8765;

const replay = (size, moves) => moves.reduce(play, newGame(size));
const parse = (text) => { try { return JSON.parse(text); } catch { return {}; } };

export default function WifiGame() {
  const [role, setRole] = useState(null); // null, "host" or "guest"
  const [size, setSize] = useState(5);
  const [hostIp, setHostIp] = useState("");

  if (role === "host") return <Host size={size} onLeave={() => setRole(null)} />;
  if (role === "guest") return <Guest ip={hostIp.trim()} onLeave={() => setRole(null)} />;

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.text}>Connect both phones to the same Wi-Fi or hotspot.</Text>
      <Text style={s.heading}>Phone 1: host</Text>
      <View style={s.row}>
        <Button title="5 x 5 dots" plain={size !== 5} onPress={() => setSize(5)} />
        <Button title="10 x 10 dots" plain={size !== 10} onPress={() => setSize(10)} />
      </View>
      <Button title="Host a game" onPress={() => setRole("host")} />
      <Text style={s.heading}>Phone 2: join</Text>
      <TextInput style={s.input} placeholder="Host address, like 192.168.1.5" placeholderTextColor="#777"
        value={hostIp} onChangeText={setHostIp} keyboardType="numbers-and-punctuation" autoCorrect={false} />
      <Button title="Join game" onPress={() => hostIp.trim() && setRole("guest")} />
    </View>
  );
}

function Host({ size, onLeave }) {
  const moves = useRef([]);
  const server = useRef(null);
  const [game, setGame] = useState(() => newGame(size));
  const [connected, setConnected] = useState(false);
  const [ip, setIp] = useState("…");
  const [error, setError] = useState("");

  const sendState = () => server.current?.send(JSON.stringify({ size, moves: moves.current }));

  // Add a move if it is that player's turn and the line is free
  function apply(line, mark) {
    const now = replay(size, moves.current);
    if (now.turn !== mark || now.board[line] !== "") return;
    moves.current = [...moves.current, line];
    setGame(play(now, line));
    sendState();
  }

  useEffect(() => {
    Network.getIpAddressAsync().then(setIp).catch(() => setIp("unknown"));
    server.current = startServer(TcpSocket, PORT, {
      onJoin: () => { setConnected(true); sendState(); },
      onMessage: (text) => apply(parse(text).line, "o"),
      onLeave: () => setConnected(false),
      onError: () => setError("Could not start hosting. Close the app and try again."),
    });
    return () => server.current.close();
  }, []);

  function restart() {
    moves.current = [];
    setGame(newGame(size));
    sendState();
  }

  return (
    <Match mode="wifi" game={game} me="x" connected={connected} error={error} onLine={(line) => apply(line, "x")} onLeave={onLeave}
      waiting={`On the other phone, join ${ip}`} onRestart={restart} />
  );
}

function Guest({ ip, onLeave }) {
  const socket = useRef(null);
  const [game, setGame] = useState(null);
  const [connected, setConnected] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ws = new WebSocket(`ws://${ip}:${PORT}`);
    socket.current = ws;
    ws.onopen = () => setConnected(true);
    ws.onmessage = (event) => {
      const { size, moves } = parse(event.data);
      if (moves) setGame(replay(size, moves));
    };
    ws.onclose = () => setConnected(false);
    ws.onerror = () => setConnected(false);
    return () => { ws.onclose = ws.onerror = null; ws.close(); };
  }, [attempt]);

  if (!game) {
    return (
      <View style={{ gap: 12 }}>
        <Text style={s.text}>Connecting to {ip}… If nothing happens, check the address and Wi-Fi.</Text>
        <Button title="Try again" onPress={() => setAttempt(attempt + 1)} />
        <Button title="Back" plain onPress={onLeave} />
      </View>
    );
  }

  return (
    <Match mode="wifi" key={game.size} game={game} me="o" connected={connected} waiting="Disconnected from the host."
      onLine={(line) => socket.current.send(JSON.stringify({ line }))} onLeave={onLeave}
      onRetry={() => setAttempt(attempt + 1)} />
  );
}

