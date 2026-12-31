// A very small WebSocket server for one player, so the host phone needs no other server.
// "tcp" is react-native-tcp-socket (or Node's "net" when testing).

// SHA-1, needed for the WebSocket greeting
export function sha1(text) {
  const bytes = Array.from(text, (c) => c.charCodeAt(0));
  const bits = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) & 255);

  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
  const rotate = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
  for (let start = 0; start < bytes.length; start += 64) {
    const w = [];
    for (let i = 0; i < 80; i++) {
      w[i] = i < 16
        ? ((bytes[start + 4 * i] << 24) | (bytes[start + 4 * i + 1] << 16) | (bytes[start + 4 * i + 2] << 8) | bytes[start + 4 * i + 3]) >>> 0
        : rotate(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) {
      const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999]
        : i < 40 ? [b ^ c ^ d, 0x6ed9eba1]
        : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc]
        : [b ^ c ^ d, 0xca62c1d6];
      const next = (rotate(a, 5) + (f >>> 0) + e + k + w[i]) >>> 0;
      e = d; d = c; c = rotate(b, 30); b = a; a = next;
    }
    [a, b, c, d, e].forEach((v, i) => { h[i] = (h[i] + v) >>> 0; });
  }
  return h.flatMap((v) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]);
}

export const acceptKey = (key) =>
  btoa(String.fromCharCode(...sha1(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));

// One message to the client. Our messages are short plain text, always under 64 KB.
function frame(opcode, text) {
  const data = Array.from(text, (c) => c.charCodeAt(0));
  const head = data.length < 126 ? [0x80 | opcode, data.length] : [0x80 | opcode, 126, data.length >> 8, data.length & 255];
  return new Uint8Array([...head, ...data]);
}

export function startServer(tcp, port, { onJoin, onMessage, onLeave, onError }) {
  let player = null; // the joined socket

  const server = tcp.createServer((socket) => {
    let buffer = [];
    let greeted = false;

    socket.on("data", (chunk) => {
      for (const byte of chunk) buffer.push(byte);

      if (!greeted) {
        const text = String.fromCharCode(...buffer);
        const end = text.indexOf("\r\n\r\n");
        if (end < 0) return;
        const key = /sec-websocket-key:\s*(\S+)/i.exec(text)?.[1];
        if (!key) return socket.destroy();
        socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n" +
          `Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`);
        greeted = true;
        buffer = buffer.slice(end + 4);
        player?.destroy(); // a reconnecting player replaces the old connection
        player = socket;
        onJoin();
      }

      // Read every complete message in the buffer
      while (buffer.length >= 2) {
        const opcode = buffer[0] & 15;
        let length = buffer[1] & 127, at = 2;
        if (length === 126) { length = (buffer[2] << 8) | buffer[3]; at = 4; }
        if (length === 127 || (buffer.length >= at && length > 4096)) return socket.destroy();
        if (buffer.length < at + 4 + length) return; // wait for the rest

        const mask = buffer.slice(at, at + 4);
        const data = buffer.slice(at + 4, at + 4 + length).map((b, i) => b ^ mask[i % 4]);
        buffer = buffer.slice(at + 4 + length);
        const text = String.fromCharCode(...data);

        if (opcode === 8) return socket.destroy(); // close
        if (opcode === 9) socket.write(frame(10, text)); // ping, reply pong
        if (opcode === 1) onMessage(text);
      }
    });

    socket.on("error", () => socket.destroy());
    socket.on("close", () => {
      if (socket === player) { player = null; onLeave(); }
    });
  });

  server.on("error", (e) => onError?.(e));
  server.listen({ port, host: "0.0.0.0", reuseAddress: true });

  return {
    send: (text) => player?.write(frame(1, text)),
    close: () => { const p = player; player = null; p?.destroy(); server.close(); },
  };
}
