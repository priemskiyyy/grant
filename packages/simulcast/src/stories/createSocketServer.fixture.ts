import { createHash } from "node:crypto";
import { createServer } from "node:http";
import type { Duplex } from "node:stream";

// It is part of the protocol, the same for every WebSocket in the world.
const MAGIC = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

/** The smallest server that a real WebSocket talks to. It only sends, and only short texts. */
export const createSocketServer = async () => {
  const sockets = new Set<Duplex>();
  const server = createServer();

  server.on("upgrade", ({ headers }, socket) => {
    const accept = createHash("sha1")
      .update(`${headers["sec-websocket-key"]}${MAGIC}`)
      .digest("base64");

    socket.write(
      [
        "HTTP/1.1 101 Switching Protocols",
        "Upgrade: websocket",
        "Connection: Upgrade",
        `Sec-WebSocket-Accept: ${accept}`,
        "\r\n",
      ].join("\r\n"),
    );
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => socket.destroy());
    socket.resume();
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const port = typeof address === "object" ? address?.port : address;

  const drop = () => {
    sockets.forEach((socket) => socket.destroy());
  };

  return {
    url: `ws://127.0.0.1:${port}`,
    isConnected: () => sockets.size > 0,
    say: (message: { channel: string; data: string }) => {
      const text = Buffer.from(JSON.stringify(message));

      sockets.forEach((socket) => {
        socket.write(Buffer.concat([Buffer.from([0x81, text.length]), text]));
      });
    },
    /** The connection breaks, as in a tunnel. */
    drop,
    close: () =>
      new Promise<void>((resolve) => {
        drop();
        server.close(() => resolve());
      }),
  };
};
