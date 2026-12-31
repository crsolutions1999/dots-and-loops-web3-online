// Internet play over Nostr: free public relays pass signed messages between the phones.
// The host holds the game, like in Wi-Fi mode. No server of your own, wallet or fee.
import { finalizeEvent, generateSecretKey, getPublicKey, verifyEvent } from "nostr-tools/pure";
import { newGame, play } from "./engine";

export const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];
const KIND = 21234; // "ephemeral": relays pass it on without storing it
export const TIMING = { beat: 3000, lost: 12000 };

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 8 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");

// One room on several relays at once, so one failing relay does not stop the game
function openRoom(code, onMessage, relays) {
  const key = generateSecretKey();
  const me = getPublicKey(key);
  const tag = "dotsboxes-" + code;
  const sockets = new Map();
  const timers = new Map();
  const seen = new Set(); // the same message arrives once from each relay
  let closed = false;
  let sent = 0; // numbers each message, so repeats are not taken for copies

  function connect(url) {
    if (closed) return;
    const ws = new WebSocket(url);
    sockets.set(url, ws);
    ws.onopen = () => ws.send(JSON.stringify(["REQ", "room", { kinds: [KIND], "#t": [tag] }]));
    ws.onmessage = ({ data }) => {
      try {
        const [type, , event] = JSON.parse(data);
        if (type !== "EVENT" || event.pubkey === me || seen.has(event.id) || !verifyEvent(event)) return;
        seen.add(event.id);
        onMessage(JSON.parse(event.content), event.pubkey);
      } catch {} // ignore anything that is not ours
    };
    ws.onerror = () => {};
    ws.onclose = () => { if (!closed) timers.set(url, setTimeout(() => connect(url), 2000)); };
  }
  relays.forEach(connect);

  return {
    id: me,
    send(message) {
      const event = finalizeEvent({ kind: KIND, created_at: Math.floor(Date.now() / 1000), tags: [["t", tag]], content: JSON.stringify({ ...message, n: sent++ }) }, key);
      const text = JSON.stringify(["EVENT", event]);
      sockets.forEach((ws) => { if (ws.readyState === 1) ws.send(text); });
    },
    close() {
      closed = true;
      timers.forEach(clearTimeout);
      sockets.forEach((ws) => ws.close());
    },
  };
}

const replay = (size, moves) => moves.reduce(play, newGame(size));

export function hostGame(size, code, onChange, relays = RELAYS) {
  let moves = [], round = 0, guest = null, heard = 0;
  const connected = () => Date.now() - heard < TIMING.lost;
  const update = () => onChange({ game: replay(size, moves), connected: connected() });
  const sendState = () => room.send({ type: "state", size, round, moves, guest });

  function apply(line, mark) {
    const game = replay(size, moves);
    if (game.turn !== mark || game.board[line] !== "") return;
    moves = [...moves, line];
    update();
    sendState();
  }

  const room = openRoom(code, (message, from) => {
    if (message.type !== "hi") return;
    if (from !== guest && connected()) return; // the game already has two players
    guest = from;
    heard = Date.now();
    const m = message.move; // only accept a move made for the current position
    if (m && m.round === round && m.at === moves.length) apply(m.line, "o");
    sendState();
    update();
  }, relays);

  const beat = setInterval(update, TIMING.beat);
  update();
  return {
    move: (line) => apply(line, "x"),
    restart() { moves = []; round++; update(); sendState(); },
    close() { clearInterval(beat); room.close(); },
  };
}

export function joinGame(code, onChange, relays = RELAYS) {
  let state = null, host = null, heard = 0, pending = null;
  const update = () => onChange({ game: state && replay(state.size, state.moves), connected: Date.now() - heard < TIMING.lost });
  const sayHi = () => room.send({ type: "hi", move: pending });

  const room = openRoom(code, (message, from) => {
    if (message.type !== "state" || (host && from !== host)) return;
    if (message.guest !== room.id) return;
    host = from;
    heard = Date.now();
    const older = state && (message.round < state.round || (message.round === state.round && message.moves.length < state.moves.length));
    if (!older) state = message;
    if (pending && (state.round !== pending.round || state.moves.length > pending.at)) pending = null;
    update();
  }, relays);

  const beat = setInterval(() => { sayHi(); update(); }, TIMING.beat);
  const first = setTimeout(sayHi, 1000);
  return {
    move(line) { if (state) { pending = { line, round: state.round, at: state.moves.length }; sayHi(); } },
    close() { clearInterval(beat); clearTimeout(first); room.close(); },
  };
}
