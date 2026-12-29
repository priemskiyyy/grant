import { createServer as createHttpServer } from "node:http";
import type { IncomingHttpHeaders, ServerResponse } from "node:http";
import type { AdapterAnswer, Loaded } from "@priemskiyyy/grant";
import type { resources } from "src/stories/desk.fixture";

type Rules = typeof resources;

/** A real server on a port, which says what one person may do. */
export const createServer = async () => {
  const asked: { url: string | undefined; headers: IncomingHttpHeaders }[] = [];

  let answer: AdapterAnswer<Rules> = {
    revision: 1,
    who: { id: "ada", teams: ["t1"] },
    held: [],
  };

  let respond = (response: ServerResponse) => {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(answer));
  };

  const server = createHttpServer(({ url, headers }, response) => {
    asked.push({ url, headers });
    respond(response);
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  const port = typeof address === "object" ? address?.port : address;

  return {
    url: `http://127.0.0.1:${port}/rights`,
    asked,
    /** From now on it says something else, and that this is newer. */
    change: (loaded: Partial<Loaded<Rules>>) => {
      answer = { ...answer, ...loaded, revision: answer.revision + 1 };
    },
    /** From now on it does something else than to answer. */
    breakDown: (how: (response: ServerResponse) => void) => {
      respond = how;
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
};
