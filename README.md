# Grant

**Who may do what, and why not.** Written once, as data, and asked by the server, the query of the list and the button. A "no" comes with its reason, and a test sends every kind of person to your real server.

> This is the first version. The query agrees with the check in a real Postgres, SQLite and D1, with random rules and random rows. Somebody saw a role disappear on an iPhone and on an Android phone. [What was checked, and what was not](docs/verification.md).

```text
if (user.role === "admin" || ticket.assignee === user.id) reply(ticket);
```

That line is on the server, a little different in the query of the list, and once more on the button. One day the three disagree. Then somebody presses a button that does nothing, or reads what is not theirs.

Once it is published:

```sh
pnpm add @priemskiyyy/grant
```

## The rules

```ts
// src/rules.ts
import { me, resource } from "@priemskiyyy/grant";

export type Ticket = {
  id: string;
  team: string;
  author: string;
  assignee: string | null;
  state: "open" | "closed";
  note: string;
};

export const resources = {
  ticket: resource<Ticket>()({
    can: ["create", "read", "reply", "delete"],
    roles: {
      admin: "everything",
      agent: { create: "always", read: "always", reply: { assignee: me } },
      customer: { create: { author: me }, read: { author: me } },
    },
    // For everybody, also for an admin.
    never: { reply: { closed: { state: "closed" } } },
    // A role on a team works on every ticket of that team.
    inside: { team: "team" },
    // Who sees and who changes one field.
    only: { note: { read: ["agent"], write: ["agent"] } },
  }),
};
```

A role, an action or a field that is not there does not compile.

## The answer

```ts
import { Grant } from "@priemskiyyy/grant";
import { resources, type Ticket } from "src/rules";

const grant = new Grant({ resources });

// Ada is an agent, and only in Support.
const rights = grant.with({
  who: { id: "ada" },
  held: [{ role: "agent", on: { type: "team", id: "support" } }],
});

const ticket: Ticket = {
  id: "k1",
  team: "support",
  author: "eve",
  assignee: "ada",
  state: "open",
  note: "She asked twice.",
};

rights.ticket.reply(ticket); // { status: "yes" }
rights.ticket.reply({ ...ticket, assignee: "bob" }); // { status: "no", because: "row" }
rights.ticket.reply({ ...ticket, state: "closed" }); // { status: "no", because: "never", rule: "closed" }
rights.ticket.reply({ ...ticket, team: "sales" }); // { status: "no", because: "role", needs: ["admin", "agent"] }
```

**Nobody knows yet is not no.** Before the rights are loaded, every answer is `unknown`. So is the answer about an object that came without a field that a rule looks at. A screen waits then, and a server refuses. [Every answer](docs/answers.md).

## The server

```ts
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { hono } from "@priemskiyyy/grant-hono";
import { Hono } from "hono";
import { db } from "src/server/db";
import { findTicket } from "src/server/find";
import { grant } from "src/server/grant";
import { getPerson } from "src/server/session";
import { tickets } from "src/server/tables";

const { needs, rights } = hono({ grant, who: getPerson });

export const app = new Hono()
  .get("/tickets", rights, async (context) => {
    const { ticket } = context.get("rights");

    // The same rules, as a condition for the database.
    const rows = await db
      .select()
      .from(tickets)
      .where(drizzle(ticket.read, tickets));

    // Without the note, for a customer.
    return context.json(rows.map((row) => ticket.pick(row)));
  })
  // Finds the ticket, checks it and hands it on. 404, 403 with the reason, or 503.
  .post("/tickets/:id/reply", needs("ticket.reply", findTicket), (context) =>
    context.json({ sent: context.get("ticket").id }),
  );
```

[oRPC](packages/orpc) and [Effect](packages/effect) have the same with an error for each reason, and [any other server](docs/server.md#any-other-server) needs three lines.

## The button

```tsx
import { useRights } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Ticket } from "src/types/Ticket";
import { match } from "ts-pattern";

export const Reply = ({ ticket }: { ticket: Ticket }) => {
  const decision = useRights((rights) => rights.ticket.reply(ticket));

  return match(decision)
    .with({ status: "yes" }, () => <Button>Reply</Button>)
    .with({ status: "unknown" }, () => <Button isLoading>Reply</Button>)
    .with({ status: "no", because: "never" }, () => <p>It is closed.</p>)
    .with({ status: "no" }, () => null)
    .exhaustive();
};
```

Somebody takes the role away on the server, and the button is gone from the open screen. [How rights get there](docs/changes.md). [Vue](packages/vue), [Solid](packages/solid) and [Svelte](packages/svelte) have the same `useRights`.

## Is the server really closed?

You have routes already, and maybe they are right. `attack` sends everybody to them: a guest, somebody without a role, and every role in the right team, in the wrong one and after it has ended.

```ts
// src/attack.test.ts
import { attack } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";
import { expect, test } from "vitest";

test("nobody replies who may not", async () => {
  const problems = await attack({
    grant,
    type: "ticket",
    rows,
    who: { id: "cleo" },
    actions: ["reply"],
    ask: async ({ person, row }) => {
      await putTickets([row]);

      const { status } = await askAs(
        person,
        "POST",
        `/tickets/${row.id}/reply`,
      );

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

It answers in sentences, such as `agent of another team could reply k1`. `plant` puts mistakes into your rules and says which of them your tests do not notice. `stress` takes roles away while requests run. [Testing](docs/testing.md).

## What it does not do

It does not sign anybody in, and it does not keep the roles: [they are in your tables](docs/roles.md). A rule has no function and asks no database, because then the list could not say the same as the check. And a hidden button protects nothing. The server asks again, every time.

The core depends on nothing and is 8.6 KB, minified and with gzip.

## Packages

| Package                                              | What it is                                                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/grant`](packages/core)                | The rules and the answers. `/testing` has `matrix`, `attack`, `plant` and `stress`, and `/mock` a screen in every state |
| [`@priemskiyyy/grant-hono`](packages/hono)           | `needs("ticket.reply", findTicket)` in front of a route                                                                 |
| [`@priemskiyyy/grant-orpc`](packages/orpc)           | The same for oRPC, and the client knows why it was a no                                                                 |
| [`@priemskiyyy/grant-effect`](packages/effect)       | The same for Effect 4, with an error for each reason                                                                    |
| [`@priemskiyyy/grant-drizzle`](packages/drizzle)     | The rows that somebody may see, in Postgres, SQLite and D1                                                              |
| [`@priemskiyyy/grant-react`](packages/react)         | `useRights`, for the web and React Native                                                                               |
| [`@priemskiyyy/grant-vue`](packages/vue)             | `useRights` for Vue 3.5                                                                                                 |
| [`@priemskiyyy/grant-solid`](packages/solid)         | `useRights` for Solid                                                                                                   |
| [`@priemskiyyy/grant-svelte`](packages/svelte)       | `useRights` for Svelte 5                                                                                                |
| [`@priemskiyyy/grant-http`](packages/http)           | Loads the rights from your server, and again when somebody comes back                                                   |
| [`@priemskiyyy/grant-simulcast`](packages/simulcast) | Loads them again when your server says so                                                                               |
| [`@priemskiyyy/grant-devtools`](packages/devtools)   | Why is this button gone? And the screen as somebody else sees it                                                        |
| [`@priemskiyyy/grant-cli`](packages/cli)             | The `grant` command: `why`, `list`, `lock` for the review, `attack`                                                     |

[`examples/desk`](examples/desk) is a small help desk with most of them, and [`examples/expo`](examples/expo) is the same one on a phone. Coding agents find a skill in the core: [who may do what](packages/core/skills/rights/SKILL.md).

## Documentation

- [What Grant is](docs/index.md) and [how to start](docs/getting-started.md)
- [The rules](docs/rules.md) and [the answers](docs/answers.md)
- [Who has what](docs/roles.md): roles in your tables, for one team, for a week, and built by a customer
- [The server](docs/server.md): routes, lists, changes and jobs
- [The screen](docs/screen.md), and [how a change gets there](docs/changes.md)
- [Testing](docs/testing.md), from a table to an attack
- [Troubleshooting](docs/troubleshooting.md)
- [What was checked](docs/verification.md), and what nobody has tried yet

MIT
