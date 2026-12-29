import { call, ORPCError } from "@orpc/server";
import { createPeople } from "@priemskiyyy/grant/testing";
import type { TestPerson } from "@priemskiyyy/grant/testing";
import { createHonoServer } from "src/stories/createHonoServer.fixture";
import { createServer } from "src/stories/createServer.fixture";
import { openTicket, resources, tickets } from "src/stories/desk.fixture";
import type { Person, Ticket } from "src/stories/desk.fixture";
import { expect, test } from "vitest";

const SOMEBODY: Person = { id: "somebody", teams: ["t1"] };

const MOVES = [
  {},
  { state: "open" },
  { team: "t2" },
  { note: "x" },
  { isLocked: true },
  { note: "x", team: "t1" },
] satisfies Partial<Ticket>[];

const isRefused = (error: unknown): error is ORPCError<string, unknown> =>
  error instanceof ORPCError;

const start = () => {
  const { router, grant, people } = createServer();
  const { ask: askHono } = createHonoServer(grant);

  /** The database knows this person from now on. */
  const enter = ({ loaded }: TestPerson<typeof resources>) => {
    const { who } = loaded;

    if (who === null) {
      return null;
    }

    people.set(who.id, loaded);

    return who.id;
  };

  const askOrpc = async (run: () => Promise<unknown>) => {
    try {
      return { status: 200, body: await run() };
    } catch (error) {
      if (isRefused(error)) {
        return { status: error.status, body: error.data };
      }

      throw error;
    }
  };

  /** What both servers say to the same person about the same ticket. */
  const createCalls = (session: string | null, row: Ticket) => {
    const { id } = row;
    const options = { context: { session } };
    const path = `/tickets/${id}`;

    return [
      ...MOVES.map((changes) => ({
        ours: () => call(router.edit, { id, changes }, options),
        theirs: () => askHono(session, "PATCH", path, changes),
      })),
      {
        ours: () => call(router.create, row, options),
        theirs: () => askHono(session, "POST", "/tickets", row),
      },
      {
        ours: () => call(router.read, { id }, options),
        theirs: () => askHono(session, "GET", path),
      },
      {
        ours: () => call(router.reply, { id }, options),
        theirs: () => askHono(session, "POST", `${path}/reply`),
      },
      {
        ours: () => call(router.delete, { id }, options),
        theirs: () => askHono(session, "DELETE", path),
      },
      {
        ours: () => call(router.list, undefined, options),
        theirs: () => askHono(session, "GET", "/tickets"),
      },
    ].map(({ ours, theirs }) => ({ ours: () => askOrpc(ours), theirs }));
  };

  return { grant, enter, createCalls };
};

test("law 7: oRPC and Hono say the same to everybody that attack sends", async () => {
  const { grant, enter, createCalls } = start();
  const missing: Ticket = { ...openTicket, id: "nothing" };
  const reached = new Set<number>();

  const compare = async (session: string | null, row: Ticket) => {
    for (const { ours, theirs } of createCalls(session, row)) {
      const said = await ours();

      expect(said).toEqual(await theirs());
      reached.add(said.status);
    }
  };

  for (const row of [...tickets, missing]) {
    for (const person of createPeople({
      grant,
      type: "ticket",
      row,
      who: SOMEBODY,
    })) {
      await compare(enter(person), row);
    }
  }

  await compare("nobody", openTicket);

  expect([...reached].sort()).toEqual([200, 403, 404, 503]);
});
