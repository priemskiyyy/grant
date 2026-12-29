import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";

const isAddress = (address: unknown): address is AddressInfo =>
  typeof address === "object" && address !== null && "port" in address;

/** Puts an app on a real port, and gives its address. */
export const listen = async (
  answer: (request: Request) => Response | Promise<Response>,
) => {
  const respond = async (
    incoming: IncomingMessage,
    outgoing: ServerResponse,
  ) => {
    const body = await text(incoming);
    const { method = "GET", url = "/", headers } = incoming;

    const response = await answer(
      new Request(`http://localhost${url}`, {
        method,
        headers: Object.entries(headers).map(([name, value]) => [
          name,
          `${value}`,
        ]),
        ...(body.length > 0 && { body }),
      }),
    );

    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(await response.text());
  };

  const server = createServer((incoming, outgoing) => {
    respond(incoming, outgoing).catch(() => outgoing.destroy());
  });

  server.listen(0);
  await once(server, "listening");

  const address = server.address();

  if (!isAddress(address)) {
    throw new Error("The server has no port");
  }

  return {
    url: `http://localhost:${address.port}`,
    close: () => server.close(),
  };
};
