import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { computerMove, LEVELS } from "../../mobile/src/computer";
import { isOver, newGame, play, score } from "../../mobile/src/engine";
import { hostGame, joinGame, newCode } from "../../mobile/src/netgame";
import "./style.css";

const replay = (size, moves) => moves.reduce(play, newGame(size));
const load = () => { try { return JSON.parse(localStorage.getItem("games")) ?? []; } catch { return []; } };
const store = (games) => { try { localStorage.setItem("games", JSON.stringify(games.slice(0, 50))); } catch {} };

function useSave(game, mode, level, savedId) {
  const id = useRef(savedId);
  useEffect(() => {
    if (!game.moves.length) { id.current = undefined; return; }
    id.current ??= Date.now();
    store([{ id: id.current, mode, level, size: game.size, moves: game.moves }, ...load().filter((g) => g.id !== id.current)]);
  }, [game.moves.length]);
}

function Board({ game, onLine, disabled, last = game.moves.at(-1) }) {
  const n = game.size, b = n - 1;
  const track = Array.from({ length: 2 * n - 1 }, (_, i) => (i % 2 ? "5fr" : "1fr")).join(" ");
  const cells = [];
  for (let y = 0; y < 2 * n - 1; y++) {
    for (let x = 0; x < 2 * n - 1; x++) {
      const key = `${x},${y}`;
      if (x % 2 === 0 && y % 2 === 0) cells.push(<span key={key} className="dot" />);
      else if (x % 2 && y % 2) {
        const owner = game.boxes[((y - 1) / 2) * b + (x - 1) / 2];
        cells.push(<span key={key} className={owner}>{owner}</span>);
      } else {
        const i = y % 2 ? n * b + ((y - 1) / 2) * n + x / 2 : (y / 2) * b + (x - 1) / 2;
        cells.push(<button key={key} aria-label={`Line ${i + 1}`} className={`${game.board[i]} ${i === last ? "last" : ""}`}
          disabled={disabled || !!game.board[i]} onClick={() => onLine(i)} />);
      }
    }
  }
  return (
    <>
      <p>x: {score(game, "x")} boxes, o: {score(game, "o")} boxes{isOver(game) ? " (game over)" : ""}</p>
      <div className="board" style={{ gridTemplateColumns: track, gridTemplateRows: track }}>{cells}</div>
    </>
  );
}

// Crackers for a win, a big sad face for a loss. "me" is empty when both players share the screen.
function Result({ game, me }) {
  if (!isOver(game)) return null;
  const x = score(game, "x"), o = score(game, "o"), winner = x === o ? "" : x > o ? "x" : "o";
  const lost = me && winner && winner !== me;
  const text = !winner ? "It’s a draw." : !me ? `Player ${winner} wins!` : lost ? "You lost." : "You won!";
  return (
    <div className="result" role="status">
      {winner && !lost && Array.from({ length: 120 }, (_, i) => {
        const angle = i * 2.4, reach = 15 + (i * 7) % 35; // spread the pieces in all directions
        return <i key={i} style={{ "--x": `${Math.cos(angle) * reach}vmax`, "--y": `${Math.sin(angle) * reach}vmax`,
          background: `hsl(${i * 47}, 85%, 55%)`, animationDelay: `${(i % 3) * 0.5}s` }} />;
      })}
      <b>{lost ? "😞" : winner ? "🎉" : "🤝"}</b>
      <p>{text}</p>
    </div>
  );
}

function Local({ size, level, saved }) {
  const [game, setGame] = useState(() => replay(size, saved?.moves ?? []));
  useSave(game, level ? "computer" : "local", level, saved?.id);
  function onLine(line) {
    let next = play(game, line);
    while (level && next.turn === "o" && !isOver(next)) next = play(next, computerMove(next, level));
    setGame(next);
  }
  return (
    <>
      <h2>{level ? "You are x" : `Player ${game.turn}'s turn`}</h2>
      <Board game={game} onLine={onLine} />
      <Result game={game} me={level ? "x" : undefined} />
      <button onClick={() => setGame(newGame(size))}>New game</button>
    </>
  );
}

function Online({ code, host, size }) {
  const net = useRef(null);
  const [{ game, connected }, setView] = useState({ game: null, connected: false });
  useEffect(() => {
    net.current = host ? hostGame(size, code, setView) : joinGame(code, setView);
    return () => net.current.close();
  }, []);
  if (!game) return <p>Joining room {code}…</p>;
  return <Match {...{ game, connected, host, code, net }} />;
}

function Match({ game, connected, host, code, net }) {
  const me = host ? "x" : "o";
  useSave(game, "online");
  return (
    <>
      <h2>Room code: {code}</h2>
      <p>You are {me}. {!connected ? "Waiting for the other player…" : game.turn === me ? "Your turn." : "Their turn."}</p>
      <Board game={game} disabled={!connected || game.turn !== me} onLine={(i) => net.current.move(i)} />
      <Result game={game} me={me} />
      {host && <button onClick={() => net.current.restart()}>New game</button>}
    </>
  );
}

function History({ onContinue }) {
  const [games, setGames] = useState(load);
  const [chosen, setChosen] = useState(null);
  const [step, setStep] = useState(0);
  if (!chosen) {
    if (!games.length) return <p>No saved games yet.</p>;
    return games.map((g) => (
      <p key={g.id}><button onClick={() => { setChosen(g); setStep(g.moves.length); }}>
        {g.mode}, {g.size} x {g.size}, {new Date(g.id).toLocaleString()}</button></p>
    ));
  }
  const total = chosen.moves.length;
  return (
    <>
      <h2>Move {step} of {total}</h2>
      <Board game={replay(chosen.size, chosen.moves.slice(0, step))} disabled />
      <button onClick={() => setStep(Math.max(0, step - 1))}>Back</button>
      <button onClick={() => setStep(Math.min(total, step + 1))}>Next</button>
      {chosen.mode !== "online" && !isOver(replay(chosen.size, chosen.moves)) &&
        <button onClick={() => onContinue(chosen)}>Continue playing</button>}
      <button onClick={() => { const rest = games.filter((g) => g.id !== chosen.id); store(rest); setGames(rest); setChosen(null); }}>Delete</button>
    </>
  );
}

function App() {
  const [screen, setScreen] = useState(null); // { name, ...settings }
  const [level, setLevel] = useState("medium");
  const [size, setSize] = useState(5);
  const [code, setCode] = useState("");
  const [computerSize, setComputerSize] = useState(10);
  const typed = code.trim().toUpperCase();
  const go = (name, more) => setScreen({ name, ...more });
  return (
    <main>
      <h1>Dots and Boxes</h1>
      {!screen && (
        <>
          <section>
            <h2>Play the computer</h2>
            <div className="row">
              <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)}>
                {Object.keys(LEVELS).map((l) => <option key={l} value={l}>{l.replace("_", " ")}</option>)}
              </select>
              <select aria-label="Computer board size" value={computerSize} onChange={(e) => setComputerSize(Number(e.target.value))}>
                <option value={5}>5 x 5 dots</option><option value={10}>10 x 10 dots</option>
              </select>
              <button className="main" onClick={() => go("play", { size: computerSize, level })}>Play computer</button>
            </div>
          </section>
          <section>
            <h2>Play a friend</h2>
            <div className="row">
              <select aria-label="Board size" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                <option value={5}>5 x 5 dots</option><option value={10}>10 x 10 dots</option>
              </select>
            </div>
            <div className="row">
              <button className="main" onClick={() => go("online", { size, host: true, code: newCode() })}>Host online</button>
              <button onClick={() => go("play", { size })}>Same screen</button>
            </div>
          </section>
          <section>
            <h2>Join a friend</h2>
            <div className="row">
              <input aria-label="Room code" placeholder="8-letter room code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} />
              <button className="main" onClick={() => typed.length === 8 && go("online", { host: false, code: typed })}>Join game</button>
            </div>
          </section>
          <section><button onClick={() => go("history")}>Previous games</button></section>
        </>
      )}
      {screen?.name === "play" && <Local {...screen} />}
      {screen?.name === "online" && <Online {...screen} />}
      {screen?.name === "history" && <History onContinue={(g) => go("play", { size: g.size, level: g.level, saved: g })} />}
      {screen && <p><button onClick={() => setScreen(null)}>Menu</button></p>}
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
