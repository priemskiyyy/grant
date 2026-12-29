import {
  attack,
  attackFields,
  attackGive,
  attackList,
  createRows,
  plant,
  stress,
} from "@priemskiyyy/grant/testing";
import type { Grant } from "@priemskiyyy/grant";
import { eq, sql } from "drizzle-orm";
import type { Folder } from "src/types/Folder";
import type { Ticket } from "src/types/Ticket";
import type { Role } from "src/types/Role";
import { resources } from "src/resources";
import { db } from "src/server/db";
import { grant } from "src/server/grant";
import { loadRights } from "src/server/loadRights";
import { tickets } from "src/server/tables";
import { app } from "src/server/app";
import { ask, askAs, setRoles } from "src/tests/ask";
import { isUntouched, putFolders, putTickets } from "src/tests/put";
import { mine, rows } from "src/tests/rows";
import { afterEach, expect, test, vi } from "vitest";
import { z } from "zod";

afterEach(() => {
  vi.restoreAllMocks();
});

const who = { id: "cleo" };
const SUPPORT: Role["on"] = { type: "team", id: "support" };

const Listed = z.array(z.object({ id: z.string() }));
const Shown = z.record(z.string(), z.unknown());

const REQUESTS = {
  read: { method: "GET", path: ({ id }: Ticket) => `/tickets/${id}` },
  reply: { method: "POST", path: ({ id }: Ticket) => `/tickets/${id}/reply` },
  edit: { method: "PATCH", path: ({ id }: Ticket) => `/tickets/${id}` },
  close: { method: "POST", path: ({ id }: Ticket) => `/tickets/${id}/close` },
  delete: { method: "DELETE", path: ({ id }: Ticket) => `/tickets/${id}` },
};

/** Everybody tries everything with every ticket. */
const attackTickets = (rules: Grant<typeof resources>) =>
  attack({
    grant: rules,
    type: "ticket",
    who,
    rows,
    actions: ["read", "reply", "edit", "close", "delete"],
    moves: { edit: [{ team: "sales" }, { note: "New" }, { title: "New" }] },
    ask: async ({ person, action, row, changes }) => {
      await putTickets([row]);

      const { method, path } = REQUESTS[action];

      const { status } = await askAs(
        person,
        method,
        path(row),
        changes ?? { title: row.title },
      );

      return status === 200 || !(await isUntouched(row));
    },
  });

/** Everybody writes a ticket. It is theirs, so only those are asked about. */
const attackNewTickets = (rules: Grant<typeof resources>) =>
  attack({
    grant: rules,
    type: "ticket",
    who,
    rows: [mine, { ...mine, team: "sales" }],
    actions: ["create"],
    ask: async ({ person, row: { title, team } }) => {
      const { status } = await askAs(person, "POST", "/tickets", {
        title,
        team,
      });

      return status === 200;
    },
  });

/** Everybody opens every ticket, and looks at what is in it. */
const attackNotes = (rules: Grant<typeof resources>) =>
  attackFields({
    grant: rules,
    type: "ticket",
    action: "read",
    who,
    rows,
    ask: async ({ person, row }) => {
      await putTickets([row]);

      const response = await askAs(person, "GET", `/tickets/${row.id}`);

      if (response.status !== 200) {
        return null;
      }

      return Shown.parse(await response.json());
    },
  });

test("nobody does more to a ticket than the rules say, and nobody less", async () => {
  expect(await attackTickets(grant)).toEqual([]);
  expect(await attackNewTickets(grant)).toEqual([]);
});

test("no customer sees a note", async () => {
  expect(await attackNotes(grant)).toEqual([]);
});

// Every mistake is a server that is attacked once more, so this one takes its time.
test(
  "these attacks would notice a mistake in the rules",
  { timeout: 180_000 },
  async () => {
    const missed = await plant({
      resources,
      type: "ticket",
      // One difference is enough, so the longest attack comes last.
      check: async (rules) => {
        const attacks = [attackNewTickets, attackNotes, attackTickets];

        for (const start of attacks) {
          const problems = await start(rules);

          if (problems.length > 0) {
            return problems;
          }
        }

        return [];
      },
      except: [
        // The server writes the author itself, so no request can try another one.
        'ticket.create by customer: without "author is me"',
        // They may not edit a ticket at all, so they write no note either.
        "ticket.note only write: everybody",
        "ticket.note only write: also agent",
      ],
    });

    expect(missed).toEqual([]);
  },
);

test("the list has what the rules allow", async () => {
  await putTickets(rows);

  const problems = await attackList({
    grant,
    type: "ticket",
    action: "read",
    who,
    rows,
    ask: async ({ person }) => {
      const response = await askAs(person, "GET", "/tickets");

      return Listed.parse(await response.json()).map(({ id }) => id);
    },
  });

  expect(problems).toEqual([]);
});

test("a new ticket belongs to whoever sends it", async () => {
  await setRoles("eve", [{ role: "customer", on: "everywhere" }]);

  const sent = { title: "Hello", team: "support", author: "ada", id: "k1" };
  const response = await ask("eve", "POST", "/tickets", sent);

  const { id } = z.object({ id: z.string() }).parse(await response.json());
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));

  expect(ticket).toMatchObject({ title: "Hello", author: "eve" });
  expect(id).not.toBe("k1");
});

test("folders are as closed as tickets", async () => {
  const folder: Folder = {
    id: "f1",
    name: "Answers",
    team: "support",
    owner: "cleo",
    isLocked: false,
  };

  const all = createRows({ grant, type: "folder", rows: [folder], who });

  const problems = await attack({
    grant,
    type: "folder",
    who,
    rows: all,
    actions: ["rename", "delete"],
    ask: async ({ person, action, row }) => {
      await putFolders([row]);

      const method = action === "delete" ? "DELETE" : "PATCH";

      const { status } = await askAs(person, method, `/folders/${row.id}`, {
        name: "New",
      });

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});

const readRoles = async (person: string) => {
  const { held } = await loadRights(person);

  return held.map(({ role }) => role);
};

test("nobody gives more than they have, and not for longer", async () => {
  const problems = await attackGive({
    grant,
    type: "team",
    action: "invite",
    who,
    rows: [{ id: "support", name: "Support" }],
    roles: ["lead", "agent"],
    ask: async ({ person, role, row }) => {
      await setRoles("eve", []);

      const path = `/teams/${row.id}/people/eve`;

      await askAs(person, "PUT", path, { role });

      // What is in the table, and not what the route says about it.
      return (await readRoles("eve")).length > 0;
    },
  });

  expect(problems).toEqual([]);
});

test("nobody takes a role away that they could not give, also not when it is a new one", async () => {
  const removeCleo = () =>
    ask("bob", "PUT", "/teams/support/people/cleo", { role: null });

  await setRoles("bob", [{ role: "lead", on: SUPPORT }]);
  await setRoles("cleo", [{ role: "admin", on: SUPPORT }]);
  expect((await removeCleo()).status).toBe(403);
  expect(await readRoles("cleo")).toEqual(["admin"]);

  // Whoever comes first, she ends up as admin: Bob takes away what she had before, or nothing.
  for (let steps = 0; steps < 12; steps += 1) {
    await setRoles("cleo", [{ role: "agent", on: SUPPORT }]);

    const removed = removeCleo();

    // The database does one thing after the other, so each of these is one step of Bob.
    for (let step = 0; step < steps; step += 1) {
      await db.execute(sql`select 1`);
    }

    await setRoles("cleo", [{ role: "admin", on: SUPPORT }]);
    await removed;
    expect(await readRoles("cleo")).toEqual(["admin"]);
  }
});

const LOST: [string, Role[]][] = [
  ["every role", []],
  // An agent has all that is given here, and only may not invite.
  ["the right to invite", [{ role: "agent", on: SUPPORT }]],
];

test.each(LOST)(
  "whoever lost %s changes nobody's role any more, also not in the last moment",
  async (_, left) => {
    await setRoles("cleo", []);
    await setRoles("bob", [{ role: "lead", on: SUPPORT }]);

    const { transaction } = db;

    // The route has said yes, and is about to write.
    vi.spyOn(db, "transaction").mockImplementationOnce(async (write) => {
      await setRoles("bob", left);

      return transaction.call(db, write);
    });

    const { status } = await ask("bob", "PUT", "/teams/support/people/cleo", {
      role: "agent",
    });

    expect({ status, cleo: await readRoles("cleo") }).toEqual({
      status: 403,
      cleo: [],
    });
  },
);

test("nobody gives a role back to themselves by sending slowly", async () => {
  await setRoles("bob", [{ role: "lead", on: SUPPORT }]);

  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();

  const slow = {
    method: "PUT",
    headers: { cookie: "person=bob", "content-type": "application/json" },
    body: readable,
    duplex: "half",
  };

  const request = app.request("/api/teams/support/people/bob", slow);

  const writer = writable.getWriter();
  const encoder = new TextEncoder();

  // Nobody takes it before the server asks for the body. What it can do without one is done by then.
  await writer.write(encoder.encode('{"role":'));
  await setRoles("bob", []);
  await writer.write(encoder.encode('"lead"}'));
  await writer.close();
  expect((await request).status).toBe(404);
  expect(await readRoles("bob")).toEqual([]);
});

test("nobody has a role after it was taken away, not even for a moment", async () => {
  await putTickets(rows);

  const problems = await stress({
    grant,
    type: "ticket",
    rows,
    actions: ["read", "reply"],
    users: ["bob", "cleo"],
    runs: 20,
    become: ({ who: person, person: { loaded } }) =>
      setRoles(person, loaded.held),
    ask: async ({ who: person, action, row }) => {
      const { method, path } = REQUESTS[action];
      const { status } = await ask(person, method, path(row));

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});

test("the line speaks as soon as it is open, because an iPhone does not see it before", async () => {
  const { body } = await ask("cleo", "GET", "/rights/events");
  const reader = body?.getReader();

  // Without the first line this waits until the test is over its time.
  expect(await reader?.read()).toEqual({
    done: false,
    value: new TextEncoder().encode(": connected\n\n"),
  });

  await reader?.cancel();
});
