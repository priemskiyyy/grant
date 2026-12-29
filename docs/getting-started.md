---
title: Getting started
description: "From no rules to a server that is closed and a test that proves it, in four files."
---

# Getting started

Four files: the rules, a server, a button and a test that tries to get in.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-hono hono
```

It is not on npm yet.

## 1. The rules

```ts
// src/resources.ts
import { me, resource } from "@priemskiyyy/grant";

export type Note = {
  id: string;
  team: string;
  author: string;
  text: string;
};

export const resources = {
  note: resource<Note>()({
    can: ["read", "write"],
    roles: {
      editor: "everything",
      member: { read: "always", write: { author: me } },
    },
    // A role on a team works on the notes of that team.
    inside: { team: "team" },
  }),
};
```

`can` is everything that somebody can do. `roles` says who may: a list of actions, or a condition for one. [All the words](./rules.md).

## 2. Who has what

That is in your database. Here it is a list, so that you can read it:

```ts
// src/grant.ts
import { Grant, type AdapterAnswer } from "@priemskiyyy/grant";
import { resources } from "src/resources";

type Rights = AdapterAnswer<typeof resources>;

/** Your table of roles. */
export const people = new Map<string, Rights>([
  [
    "ada",
    {
      revision: 1,
      who: { id: "ada" },
      held: [{ role: "editor", on: { type: "team", id: "t1" } }],
    },
  ],
  [
    "bob",
    {
      revision: 1,
      who: { id: "bob" },
      held: [{ role: "member", on: { type: "team", id: "t1" } }],
    },
  ],
]);

export const grant = new Grant({
  resources,
  adapter: {
    load: async ({ who }) =>
      people.get(who) ?? { revision: 0, who: { id: who }, held: [] },
  },
});
```

`revision` goes up with every change of the roles of this person, so that a slow old answer never wins against a new one. [The table for it](./roles.md#in-your-database).

## 3. The server

```ts
// src/app.ts
import { hono } from "@priemskiyyy/grant-hono";
import { Hono, type Context } from "hono";
import { grant } from "src/grant";
import type { Note } from "src/resources";

export const notes = new Map<string, Note>([
  ["n1", { id: "n1", team: "t1", author: "bob", text: "Buy milk" }],
  ["n2", { id: "n2", team: "t2", author: "eve", text: "Say nothing" }],
]);

const { needs } = hono({
  grant,
  // A stand-in, so that this page needs no login. Anybody can write a header, so take the id from your session here.
  who: (context) => context.req.header("x-person") ?? null,
});

const findNote = (context: Context) => notes.get(context.req.param("id") ?? "");

export const app = new Hono()
  .get("/notes/:id", needs("note.read", findNote), (context) =>
    context.json(context.get("note")),
  )
  .put(
    "/notes/:id",
    needs("note.write", findNote, {
      changes: async ({ req }) => ({ text: await req.text() }),
    }),
    (context) => {
      const note = { ...context.get("note"), ...context.get("changes") };

      notes.set(note.id, note);

      return context.json(note);
    },
  );
```

`needs` finds the note, reads what shall change, loads the rights, checks, and hands both on. Whoever may not read a note gets the same 404 as for one that is not there. [More about servers](./server.md).

## 4. Try to get in

```ts
// src/app.test.ts
import { attack, createRows } from "@priemskiyyy/grant/testing";
import { app, notes } from "src/app";
import { grant, people } from "src/grant";
import { expect, test } from "vitest";

const who = { id: "ada" };

const rows = createRows({
  grant,
  type: "note",
  who,
  rows: [
    { id: "n1", team: "t1", author: "ada", text: "Mine" },
    { id: "n2", team: "t2", author: "eve", text: "Not mine" },
  ],
});

test("nobody reads or writes a note who may not", async () => {
  let revision = 1;

  const problems = await attack({
    grant,
    type: "note",
    who,
    rows,
    ask: async ({ person, action, row }) => {
      const { who: somebody, held } = person.loaded;

      revision += 1;
      notes.set(row.id, row);

      if (somebody !== null) {
        people.set(somebody.id, { revision, who: somebody, held });
      }

      const response = await app.request(`/notes/${row.id}`, {
        headers: { ...(somebody !== null && { "x-person": somebody.id }) },
        ...(action === "write" && { method: "PUT", body: "New" }),
      });

      return response.status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

A guest, somebody without a role, and an editor and a member in the right team, in the wrong one, and after their role has ended: all of them send real requests. Take `needs` away from one route, and the test says who got in:

```text
a guest could write n1
somebody without a role could write n1
editor of another team could write n1
editor until yesterday could write n1
...
```

## 5. The button

```tsx
// src/WriteButton.tsx
import { useRights } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Note } from "src/resources";
import { match } from "ts-pattern";
import type { grant } from "src/grant";

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}

export const WriteButton = ({ note }: { note: Note }) => {
  const decision = useRights((rights) => rights.note.write(note));

  return match(decision)
    .with({ status: "yes" }, () => <Button>Write</Button>)
    .with({ status: "unknown" }, () => <Button isLoading>Write</Button>)
    .with({ status: "no", because: "row" }, () => (
      <p>Only {note.author} writes here.</p>
    ))
    .with({ status: "no" }, () => null)
    .exhaustive();
};
```

The page loads its rights from your server, with [`@priemskiyyy/grant-http`](./packages/http.md). [The screen](./screen.md) goes on from here.

## Next

- [The rules](./rules.md), all of them on one page.
- [Who has what](./roles.md), with the tables.
- [`examples/desk`](https://github.com/priemskiyyy/grant/tree/main/examples/desk) is a small app with everything in it. Start it, open it in two browsers, and take a role away.
