---
title: Testing
description: "A table of who may do what, an attack on your real server, mistakes planted into your rules, and roles that disappear while requests run."
---

# Testing

`@priemskiyyy/grant/testing` is for tests, and nothing of it gets into your app. It needs no test runner: everything returns what is wrong as a list of sentences.

| You want to know                                                | Ask                                               |
| --------------------------------------------------------------- | ------------------------------------------------- |
| Do the rules say what we meant?                                 | [`matrix`](#a-table-that-a-person-wrote)          |
| Is every route closed, and open for whom it should be?          | [`attack`](#attack-your-server)                   |
| Has a list exactly the right rows? Does a field get out?        | [`attackList`, `attackFields`](#lists-and-fields) |
| Can somebody give more than they have?                          | [`attackGive`](#giving-a-role)                    |
| Would my tests notice a mistake?                                | [`plant`](#are-the-tests-worth-anything)          |
| Does somebody keep a role for a moment after it was taken away? | [`stress`](#roles-that-disappear)                 |
| Has somebody more rights than before this pull request?         | [`createLock`](#a-lock-for-the-review)            |
| Does the screen look right in every state?                      | [`createTestGrant`](#a-screen)                    |

## A table that a person wrote

The rules are code, and code is wrong now and then. Write down once more what each role may do, and let the two be compared:

```ts
// src/rules.test.ts
import { matrix } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { mine } from "src/tests/rows";
import { expect, test } from "vitest";

test("who may do what with a ticket of somebody else", () => {
  const problems = matrix({
    grant,
    type: "ticket",
    row: { ...mine, assignee: "bob", author: "eve" },
    // prettier-ignore
    expect: {
      nobody:   { create: "role", read: "role", reply: "role", edit: "role", close: "role", delete: "role" },
      admin:    { create: "yes",  read: "yes",  reply: "yes",  edit: "yes",  close: "yes",  delete: "never open" },
      lead:     { create: "yes",  read: "yes",  reply: "yes",  edit: "yes",  close: "yes",  delete: "role" },
      agent:    { create: "yes",  read: "yes",  reply: "row",  edit: "role", close: "row",  delete: "role" },
      customer: { create: "row",  read: "row",  reply: "role", edit: "role", close: "role", delete: "role" },
    },
  });

  expect(problems).toEqual([]);
});
```

A new role or a new action does not compile until it is in the table. `"never open"` is the `never` with this name.

## Attack your server

The rules can be right, and one route forgot to ask. `attack` sends everybody to your server with every object, and compares what happened with the rules.

```ts
// src/tickets.test.ts
import { attack } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { isUntouched, putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";
import { expect, test } from "vitest";

test("a ticket is edited by whom the rules allow, and by nobody else", async () => {
  const problems = await attack({
    grant,
    type: "ticket",
    rows,
    who: { id: "cleo" },
    actions: ["edit"],
    // A move is a question about before and after.
    moves: { edit: [{ team: "sales" }, { note: "New" }] },
    ask: async ({ person, row, changes }) => {
      await putTickets([row]);

      const { status } = await askAs(
        person,
        "PATCH",
        `/tickets/${row.id}`,
        changes ?? { title: row.title },
      );

      // Also when the route wrote first and said no after it.
      return status === 200 || !(await isUntouched(row));
    },
  });

  expect(problems).toEqual([]);
});
```

**`ask` has to do it for real:** put the object back, write the roles of this person into your database, sign in as them, send the request, and say whether it was done. The closer it is to a browser, the more it finds. [`examples/desk`](https://github.com/priemskiyyy/grant/tree/main/examples/desk/src/tests) has the few lines that this takes.

Everybody who comes has the same id, each time with other roles. That is `who`, and `{ id: "somebody" }` without it, so somebody with this id has to be in your table of people. What a row or a move names has to be there, too: a move into a team that does not exist fails for everybody, and says nothing about the rights.

Who comes:

- a guest, and somebody without a role
- every role of your rules, everywhere
- every role in the right place, in another one, and after it has ended
- every role in a team that has the id of this ticket, for a server that compares ids and forgets what they are of
- somebody with a small role here and a bigger one somewhere else, for a server that finds the role in one line of its table and the place in the next one
- the roles that you give as `custom`, as your customers build them

That is some hundred requests for one object. Vitest gives a test five seconds, so raise `testTimeout` before a slow machine finds out.

Both ways count. `agent of another team could edit k1` is a hole. `lead everywhere could not edit k1` is a bug that somebody will call about.

An object without a field that the rules look at, or with something else in it, is a mistake in the test, and all of these helpers throw and name the field. A server that says no to it is right, so the test would be green whatever your rules are.

When a line surprises you, let the rules tell why. A `never` is the usual answer to `admin everywhere could close k1`:

```ts
import { describeWhy } from "@priemskiyyy/grant";
import { createPeople } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { mine } from "src/tests/rows";

const row = { ...mine, state: "closed" } satisfies typeof mine;
const people = createPeople({ grant, type: "ticket", row });
const admin = people.find(({ name }) => name === "admin everywhere");

if (admin !== undefined) {
  const { ticket } = grant.with(admin.loaded);

  console.log(describeWhy(ticket.close.why(row)).join("\n"));
}
```

### Rows that are different enough

A rule about a limit of 50 is only tested by a payment of 50 and one of 51. `createRows` makes them out of your rules:

```ts
import { createRows } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { mine } from "src/tests/rows";

export const rows = createRows({
  grant,
  type: "ticket",
  who: { id: "cleo" },
  rows: [mine, { ...mine, id: "k2", author: "eve", assignee: "bob" }],
});
```

The new ones are `k1-1`, `k1-2` and so on. It takes your rows and changes one field at a time, to a value where one of your rules changes its mind. It invents no values, because your database may not take them. So give it two rows that are as different as they can be.

## Lists and fields

A list that shows one row too many is a hole as well, and a note that a customer can read in the network tab is one, too.

```ts
// src/lists.test.ts
import { attackFields, attackList } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";
import { expect, test } from "vitest";
import { z } from "zod";

const Listed = z.array(z.object({ id: z.string() }));
const Shown = z.record(z.string(), z.unknown());

test("the list has the right rows, and no field gets out", async () => {
  await putTickets(rows);

  const inTheList = await attackList({
    grant,
    type: "ticket",
    action: "read",
    rows,
    who: { id: "cleo" },
    ask: async ({ person }) => {
      const response = await askAs(person, "GET", "/tickets");

      return Listed.parse(await response.json()).map(({ id }) => id);
    },
  });

  const inTheTicket = await attackFields({
    grant,
    type: "ticket",
    action: "read",
    rows,
    who: { id: "cleo" },
    ask: async ({ person, row }) => {
      const response = await askAs(person, "GET", `/tickets/${row.id}`);

      // Nothing was shown at all, and `attack` looks after that.
      if (response.status !== 200) {
        return null;
      }

      return Shown.parse(await response.json());
    },
  });

  expect([...inTheList, ...inTheTicket]).toEqual([]);
});
```

## Giving a role

`attack` asks about one action, and whether a role may be given depends on the role as well. `attackGive` sends everybody to give every role:

```ts
// src/giving.test.ts
import { attackGive } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { loadRights } from "src/server/loadRights";
import { askAs, setRoles } from "src/tests/ask";
import { expect, test } from "vitest";

test("nobody gives more than they have, and not for longer", async () => {
  const problems = await attackGive({
    grant,
    type: "team",
    // What they have to be allowed before they give anything.
    action: "invite",
    who: { id: "cleo" },
    rows: [{ id: "support", name: "Support" }],
    // The ones that your route takes.
    roles: ["lead", "agent"],
    ask: async ({ person, role, row }) => {
      await setRoles("eve", []);
      await askAs(person, "PUT", `/teams/${row.id}/people/eve`, { role });

      // What is in the table, and not what the route says about it.
      const { held } = await loadRights("eve");

      return held.length > 0;
    },
  });

  expect(problems).toEqual([]);
});
```

It has to be a yes exactly when both questions are: `every(rights.team.invite(team), rights.team.give(role, team))`. Everybody from `attack` comes, and some of them once more:

- **With a role that ends.** A route that forgets it is a line such as `lead of this team until 2100-01-01T00:00:00.000Z could give lead on support`. When your route takes an end, too, say which ones it is asked for: `untils: [null, nextYear]`. Then somebody comes whose role ends a minute before each of them.
- **With all other roles in another team.** That is for a route that asks here whether they may invite, and forgets the team when it asks what they have.

### In the last moment

"May I invite" can change between the check and the write, so [the route asks again inside of the transaction](./changes.md#one-door-for-every-change). A test of that has to do something exactly in between. The transaction is a good place for it:

```ts
// src/race.test.ts
import { db } from "src/server/db";
import { loadRights } from "src/server/loadRights";
import { ask, setRoles } from "src/tests/ask";
import type { Role } from "src/types/Role";
import { expect, test, vi } from "vitest";

const support: Role["on"] = { type: "team", id: "support" };

test("whoever may invite nobody any more does not do it", async () => {
  await setRoles("cleo", []);
  await setRoles("bob", [{ role: "lead", on: support }]);

  const { transaction } = db;

  // The route has said yes, and is about to write.
  vi.spyOn(db, "transaction").mockImplementationOnce(async (write) => {
    await setRoles("bob", [{ role: "agent", on: support }]);

    return transaction.call(db, write);
  });

  await ask("bob", "PUT", "/teams/support/people/cleo", { role: "agent" });

  expect((await loadRights("cleo")).held).toEqual([]);
});
```

**Take away one right, and not all of them.** Bob is an agent now, so he still has everything that he gives, and only `invite` says no. With no role at all both questions say no, and the test is green for a route that forgot one of them.

## Are the tests worth anything?

`plant` puts one mistake after another into your rules, such as a forgotten condition, an action too many or a `never` that is gone. It runs your test with each, and returns the mistakes that nobody noticed.

```ts
// src/plant.test.ts
import { matrix, plant } from "@priemskiyyy/grant/testing";
import { me, resource } from "@priemskiyyy/grant";
import { expect, test } from "vitest";

type Folder = { id: string; owner: string; isLocked: boolean };

const resources = {
  folder: resource<Folder>()({
    can: ["read", "delete"],
    roles: { editor: { read: "always", delete: { owner: me } } },
    never: { delete: { locked: { isLocked: true } } },
  }),
};

test("one row is not enough", async () => {
  const missed = await plant({
    resources,
    type: "folder",
    check: (grant) =>
      matrix({
        grant,
        type: "folder",
        who: { id: "ada" },
        row: { id: "f1", owner: "ada", isLocked: false },
        expect: {
          nobody: { read: "role", delete: "role" },
          editor: { read: "yes", delete: "yes" },
        },
      }),
  });

  // Nobody asked about the folder of somebody else, and nobody about a locked one.
  expect(missed).toEqual([
    'folder.delete by editor: without "owner is me"',
    "folder.delete never locked: forgotten",
  ]);
});
```

In your own test, `check` is your attack, and `missed` should be empty. The rules in `grant` are the wrong ones then, and your server still has the right ones, so the two disagree when a row shows it. It says nothing about your routes: `attack` does that.

It plants mistakes into every action of this type, and into the locked fields. When your check asks about some of them, say which, with `actions: ["close"]`.

It takes a while with a real server, because it runs everything once for each mistake. An attack stops at the first difference then. Some mistakes change nothing, because something else forbids it already. Look at each of them, and put its name into `except`.

## Roles that disappear

```ts
// src/stress.test.ts
import { stress } from "@priemskiyyy/grant/testing";
import { grant } from "src/server/grant";
import { ask, setRoles } from "src/tests/ask";
import { putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";
import { expect, test } from "vitest";

test("nobody keeps a role for a moment", async () => {
  await putTickets(rows);

  const problems = await stress({
    grant,
    type: "ticket",
    rows,
    actions: ["read"],
    users: ["bob", "cleo"],
    runs: 5,
    become: ({ who, person }) => setRoles(who, person.loaded.held),
    ask: async ({ who, row }) => {
      const { status } = await ask(who, "GET", `/tickets/${row.id}`);

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

It plays random histories: roles come and go while requests of two people run at the same time. An answer is wrong when it was right at no moment between question and answer. That finds a cache that keeps too long, and a server that mixes two people up. The failure is short, and has a `seed` to play it again.

- **The two people** are `ada` and `bob`, unless you say who. They have to be in your table of people.
- **For a list,** `ask` says whether this row was in it.
- It plays 100 histories with 12 steps each. `runs` and `steps` change that.
- **One connection proves less.** PGlite does one thing after the other, so two requests never meet in the database. When you have a real Postgres in CI, let this one run there.

## A lock for the review

```ts
// src/lock.test.ts
import { createLock } from "@priemskiyyy/grant/testing";
import { resources } from "src/resources";
import { expect, test } from "vitest";

test("who may do what", () => {
  expect(createLock({ folder: resources.folder })).toMatchObject({
    "folder.delete by editor": ["owner is me"],
    "folder.delete never locked": ["isLocked is true"],
    "folder.read by viewer": ["always"],
  });
});
```

Keep the whole lock in a file: with `toMatchSnapshot()`, or with [`grant lock`](./packages/cli.md), which also says whether somebody may do **more** than before. It writes down what the rules mean and not how they look. Moving lines around changes nothing, and one forgotten condition is a red line in the review.

## A screen

```tsx
// src/web/Folder.test.tsx
// @vitest-environment jsdom
import { GrantProvider } from "@priemskiyyy/grant-react";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { act, render, screen } from "@testing-library/react";
import { resources } from "src/resources";
import { Screen } from "src/web/Screen";
import { expect, test } from "vitest";

test("a role is taken away while the screen is open", async () => {
  // `who` is there for the rules with `me`.
  const { grant, become, forget, fail } = createTestGrant(resources, {
    who: { id: "ada" },
  });

  render(
    <GrantProvider grant={grant}>
      <Screen />
    </GrantProvider>,
  );

  const button = screen.getByRole("button", { name: "Rename" });

  await act(() => become({ role: "editor", on: { type: "folder", id: "f1" } }));
  expect(button).toHaveProperty("disabled", false);

  // No network. What was known stays.
  await act(fail);
  expect(button).toHaveProperty("disabled", false);

  await act(() => become());
  expect(button).toHaveProperty("disabled", true);

  act(forget);
  expect(button).toHaveProperty("disabled", true);
});
```

## An adapter of your own

`testAdapter` holds yours to what Grant expects: it says what the server knows, with every role and the moment when it ends, an outage is no empty list, and it stops when it is told to. When nobody in your app puts roles together, add `custom: false`.

```ts
// src/adapter.test.ts
import type { Loaded } from "@priemskiyyy/grant";
import { testAdapter } from "@priemskiyyy/grant/testing";
import type { resources } from "src/resources";
import { expect, test } from "vitest";

type Rights = Loaded<typeof resources>;

test("it keeps its promises", async () => {
  const problems = await testAdapter<typeof resources>(() => {
    let held: Rights["held"] = [];
    let revision = 0;
    let isDown = false;
    const listeners = new Set<() => void>();

    return {
      who: "ada",
      adapter: {
        load: async ({ who }) => {
          if (isDown) {
            throw new Error("No connection.");
          }

          return { revision, who: { id: who }, held };
        },
        listen: ({ changed }) => {
          listeners.add(changed);

          return () => {
            listeners.delete(changed);
          };
        },
      },
      change: (next) => {
        held = next;
        revision += 1;
        listeners.forEach((tell) => {
          tell();
        });
      },
      fail: () => {
        isDown = true;
      },
    };
  });

  expect(problems).toEqual([]);
});
```

## From the command line

`grant attack`, `grant plant` and `grant stress` run the same with your `grant.config.ts`, against a server that is already running, too. [The command](./packages/cli.md).
