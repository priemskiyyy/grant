---
name: rights
description: 'Use when code decides who may see, change, delete or invite in a project with `@priemskiyyy/grant`. Also when somebody writes `user.role === "admin"`, `isAdmin`, `canEdit` or `if (ticket.owner === user.id)`. Also when an action, a role, a route, a list or a field is added that not everybody may use, when something moves into another team, or when a role is given or taken. Also for a test of rights, and for the question why somebody may not do something, or could. Not for signing in, and not for feature flags.'
metadata:
  purpose: "Teach that a rule is written once as data, that the server asks it every time through needs or where, that every answer is handled with its reason, that a change is two questions, and that attack proves every route."
  type: core
  library: "@priemskiyyy/grant"
  library_version: "0.2.1"
sources:
  - src/types/Definition.ts
  - src/types/Decision.ts
  - src/types/RightsOf.ts
  - src/types/Held.ts
  - src/Grant.ts
  - src/rights/admit.ts
  - src/rights/createExplain.ts
  - src/testing/attack.ts
  - src/testing/attackGive.ts
  - src/testing/stress.ts
  - src/testing/plant.ts
  - src/mock/createTestGrant.ts
  - priemskiyyy/grant:docs/getting-started.md
  - priemskiyyy/grant:docs/rules.md
  - priemskiyyy/grant:docs/answers.md
  - priemskiyyy/grant:docs/server.md
  - priemskiyyy/grant:docs/testing.md
requires: []
---

# Rights

**A rule is written once, as data. The server asks it every time, the list is made of it, and the button only hides itself.**

## Rules

- **The rules are in one file,** mostly `src/resources.ts`. Never write `if (user.role === …)` anywhere else, and never copy a condition into a query or a component.
- **The server decides.** Every route goes through `needs` (Hono, oRPC, Effect) or `admit`. Every list goes through `drizzle(rights.ticket.read, tickets)`. A hidden button protects nothing.
- **Handle every answer.** `yes`, `no` with `because`, and `unknown`. `unknown` is not no: a screen waits, a server says 503. Compare with `status === "yes"`, never with `status !== "no"`.
- **A change is two questions,** about the object before and after. Give `needs` the `changes`, and save what comes back as `changes`, never the body. That is for what somebody **sends**. What an action does by itself, such as `close`, is no change: ask about the object as it is.
- **Load the whole object** before you ask. A missing field is `unknown`, and on a server an error. `rights.ticket.reply.needs` lists the fields.
- **The person comes from the session,** and so does the author of something new. Never from the body or the address.
- **Never make a red test green by loosening a rule,** and never with `except` before you know why the mistake changes nothing.
- **Do not decide alone who may do something new.** Go through every role of this resource, and ask when nobody said it. When nobody can answer now, leave it closed, and say so in your report: role by role, with the reason.
- **Every route is in an `attack`.** A new route without one is not done.

## The words of a rule

```ts
import { me, my, resource } from "@priemskiyyy/grant";

type Order = {
  id: string;
  shop: string;
  customer: string;
  total: number;
  state: "new" | "paid";
  note: string;
};

type Person = { id: string; limit: number };

export const order = resource<Order, Person>()({
  can: ["create", "read", "edit", "refund"],
  roles: {
    // Gets every new action by itself. Only for somebody who may really do everything.
    admin: "everything",
    // A list: always.
    clerk: ["create", "read", "edit"],
    // An object: all of its fields have to hold. A list of objects: one of them.
    support: { read: "always", refund: { total: { lte: my("limit") } } },
    customer: { create: { customer: me }, read: { customer: me } },
  },
  // For everybody, also for an admin. The name comes with the answer.
  never: { refund: { unpaid: { state: "new" } } },
  // A role on a shop works on the orders of that shop.
  inside: { shop: "shop" },
  // Who sees and who changes one field.
  only: { note: { read: ["clerk", "support"], write: ["clerk"] } },
});
```

A condition is a value, `me`, `my("fact")`, `{ not }`, `{ in: [] }`, `{ gte, lte }` for numbers, or `{ has }` for a field with a list. `anyone` is a role that everybody has, also a guest.

`create` is asked before there is an object. A role on one order does not create, and a role on the shop does.

## A new action

1. Add it to `can`. `"everything"` has it now. Is that right for each of those roles?
2. Go through **every other role**, and write down yes, no or a condition. What you leave out is no.
3. Is there a state in which nobody may do it? That is a `never`.
4. Where the project has a `matrix`, a `createExplain` or a `match` over `rule`, TypeScript asks for the new line. Fill it with what was decided, and not with what the code gives.
5. Run `pnpm exec grant lock` when there is a `grant.lock.json`. The review reads the new lines. Do not start such a file unasked.
6. Add the route, and add the action to the `attack` in the same change.

## A route

```ts
import { hono } from "@priemskiyyy/grant-hono";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "src/server/db";
import { findTicket } from "src/server/find";
import { grant } from "src/server/grant";
import { TicketChanges } from "src/server/schemas";
import { getPerson } from "src/server/session";
import { tickets } from "src/server/tables";

const { needs } = hono({ grant, who: getPerson });

export const app = new Hono()
  .get("/tickets/:id", needs("ticket.read", findTicket), (context) =>
    // Without the fields that this person may not see.
    context.json(context.get("rights").ticket.pick(context.get("ticket"))),
  )
  .patch(
    "/tickets/:id",
    needs("ticket.edit", findTicket, {
      changes: async ({ req }) => TicketChanges.parse(await req.json()),
    }),
    async (context) => {
      await db
        .update(tickets)
        .set(context.get("changes"))
        .where(eq(tickets.id, context.get("ticket").id));

      return context.json({ status: "ok" });
    },
  );
```

`needs` answers 404 for what is not there **and** for what this person may not read, 403 with `because`, and 503 when nobody could say it. Do not change the 404 into a 403. A body that your schema refuses is an error before anything is asked, so it tells nobody what is there. Turn it into a 400 in `onError`. Make one `hono()` for the whole app, and export `needs` and `rights` from there.

Read a body in `changes` or in `find`, never behind `needs`: the rights are loaded after it, or somebody who sends slowly keeps a role that is gone. A body that is neither the object nor a change of it, such as `{ role }`, goes into a validator **in front of** `needs`, and the route takes it from there.

Effect: `yield* needs.ticket.edit(yield* findTicket(id), { changes })`, with `provide(...)` around what the handler does and not in a middleware. oRPC: `.input(schema).use(needs("ticket.edit", ({ input }) => findTicket(input.id), { changes: ({ input }) => input.changes }))`, always behind `.input`, and `.errors(refusals<typeof resources>())` so that the client knows the reason. Anything else: `admit(await grant.for(person), { action: "ticket.edit", row, changes })`, with the rights loaded after the body and the object.

## A list

```ts
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { hono } from "@priemskiyyy/grant-hono";
import { Hono } from "hono";
import { db } from "src/server/db";
import { grant } from "src/server/grant";
import { getPerson } from "src/server/session";
import { tickets } from "src/server/tables";

const { rights } = hono({ grant, who: getPerson });

export const app = new Hono().get("/tickets", rights, async (context) => {
  const { ticket } = context.get("rights");
  const rows = await db
    .select()
    .from(tickets)
    .where(drizzle(ticket.read, tickets));

  return context.json(rows.map((row) => ticket.pick(row)));
});
```

The database filters. Never `rows.filter(…)` after the query, and never `not(drizzle(…))`. Put your own conditions next to it with `and`.

## A button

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

Never write a sentence next to one button. The words for every reason are in one place, made with `createExplain<typeof resources>({ rights, fields, role, row, field, never })`, mostly in `src/web/explain.ts`. A new `never` asks for its words there, and `explain(decision)` gives them.

After an `await`, ask again: `grant.rights.get().ticket.reply(ticket)` with `useGrant()`.

Vue, Solid and Svelte have the same names in `@priemskiyyy/grant-vue`, `-solid` and `-svelte`. There `useRights` and `useGrant` give something to read: `decision.value`, `decision()` and `decision.current`.

A download, a stream or a socket is checked once, at its beginning. Ask again with `await grant.for(person)` before each part.

## Giving a role

Two questions, always both: `every(rights.folder.share(folder), rights.folder.give("editor", folder))`. The first is an action of yours, and the second says that nobody gives more than they have.

Write the role and raise the `revision` of the person in one transaction, and tell the open screens after it. When there is one function for that, such as `changeRoles`, use it, and never write to the table of roles next to it.

**Ask both questions once more inside of that transaction,** with the rights of whoever does it as they are now. Otherwise somebody gives a role back to themselves that they just lost:

```ts
import { every } from "@priemskiyyy/grant";
import { changeRoles } from "src/server/changeRoles";
import { grant } from "src/server/grant";
import { loadRights } from "src/server/loadRights";
import { roles } from "src/server/tables";
import type { Role } from "src/types/Role";
import type { Team } from "src/types/Team";

/** Makes somebody an agent of this team, or says why not. */
export const addAgent = (by: string, person: string, team: Team) =>
  changeRoles(
    person,
    async (tx) => {
      // With `tx`. `grant.for(by)` would go over another connection, and wait for this one.
      const { invite, give } = grant.with(await loadRights(by, tx)).team;
      const answer = every(invite(team), give("agent", team));

      if (answer.status === "yes") {
        const place: Role["on"] = { type: "team", id: team.id };

        await tx.insert(roles).values({ person, role: "agent", place });
      }

      return answer;
    },
    // Locks the row of both people, always in the order of their ids.
    { by },
  );
```

- Taking a role away asks `give` for **that** role, too: nobody removes somebody who may do more. Read what they have inside of the transaction as well.
- `every(...list)` alone does not compile, because an empty list would be a yes. Put a question in front.
- `more than yours` can name something **inside** of the place, such as `ticket.delete` for a role on a folder. A role on a team gives one on a folder only when the rules show that everything in there is in the same team: one field with the same name on both, or `has` with everything around it. With several ways, such as `["team", "sharedWith"]`, only a role on the folder itself does. `["team", { shared: "sharedWith" }]` says which one is only a share, and then a role on the team that it is in gives one again. That is no bug, so do not go around `give`.
- Giving to yourself is a yes when you have as much. When your task says "somebody else", check that yourself.
- A role that the code no longer has can be given by nobody, so this does not take it away either.

## Test it

A test sends real requests to the real server. It needs three small things of your app. This is how they look when the roles are in a table and the session is a cookie:

```ts
// src/tests/ask.ts
import type { TestPerson } from "@priemskiyyy/grant/testing";
import { eq } from "drizzle-orm";
import type { resources } from "src/resources";
import { app } from "src/server/app";
import { changeRoles } from "src/server/changeRoles";
import { roles } from "src/server/tables";
import type { Role } from "src/types/Role";

/** From now on they have these roles, and no others. */
export const setRoles = (person: string, held: Role[]) =>
  changeRoles(person, async (tx) => {
    await tx.delete(roles).where(eq(roles.person, person));

    for (const { role, on, until } of held) {
      await tx.insert(roles).values({ person, role, place: on, until });
    }
  });

/** One request, as the browser of this person sends it. */
export const ask = (
  who: string | null,
  method: string,
  path: string,
  body?: unknown,
) =>
  app.request(`/api${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(who !== null && { cookie: `person=${who}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

/** The same for somebody out of `attack`: their roles go into the database first. */
export const askAs = async (
  { loaded: { who, held } }: TestPerson<typeof resources>,
  method: string,
  path: string,
  body?: unknown,
) => {
  // A guest has no `who` and no roles.
  if (who !== null) {
    await setRoles(who.id, held);
  }

  return ask(who?.id ?? null, method, path, body);
};
```

```ts
// src/tests/put.ts
import { isDeepStrictEqual } from "node:util";
import { eq } from "drizzle-orm";
import { db } from "src/server/db";
import { tickets } from "src/server/tables";
import type { Ticket } from "src/types/Ticket";

/** These are the tickets now. What the request before did is gone. */
export const putTickets = async (rows: Ticket[]) => {
  await db.delete(tickets);
  await db.insert(tickets).values(rows);
};

export const isUntouched = async (row: Ticket) => {
  const [found] = await db.select().from(tickets).where(eq(tickets.id, row.id));

  return isDeepStrictEqual(found, row);
};
```

```ts
// src/tickets.test.ts
import type { Grant } from "@priemskiyyy/grant";
import { attack, createRows, plant } from "@priemskiyyy/grant/testing";
import { resources } from "src/resources";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { isUntouched, putTickets } from "src/tests/put";
import type { Ticket } from "src/types/Ticket";
import { expect, test } from "vitest";

// Somebody who is in the table of people. Everybody who comes has this id, each time with other roles.
const who = { id: "cleo" };

const mine: Ticket = {
  id: "k1",
  title: "The invoice has no name",
  team: "support",
  author: "cleo",
  assignee: "cleo",
  state: "open",
  note: "Asked twice.",
};

// Two rows that are as different as they can be. The others are made of these and of the rules, as `k1-1` and so on.
const rows = createRows({
  grant,
  type: "ticket",
  who,
  rows: [
    mine,
    { ...mine, id: "k2", author: "eve", assignee: "bob", state: "closed" },
  ],
});

const attackEdit = (rules: Grant<typeof resources>) =>
  attack({
    grant: rules,
    type: "ticket",
    who,
    rows,
    actions: ["edit"],
    // Into another team that exists, and one of the locked fields.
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

test("nobody edits a ticket who may not, and everybody else does", async () => {
  expect(await attackEdit(grant)).toEqual([]);
});

test("these tickets would show a mistake in the rules", async () => {
  const missed = await plant({
    resources,
    type: "ticket",
    actions: ["edit"],
    check: attackEdit,
  });

  expect(missed).toEqual([]);
});
```

Do not hand the roles to the server in another way, or you test something else than the server. Everything that a row or a move names has to exist: a move to a team that is not there fails for everybody, and says nothing about the rights.

A list and a field are tests of their own:

```ts
// src/lists.test.ts
import {
  attackFields,
  attackList,
  type TestPerson,
} from "@priemskiyyy/grant/testing";
import type { resources } from "src/resources";
import { grant } from "src/server/grant";
import { askAs } from "src/tests/ask";
import { putTickets } from "src/tests/put";
import { rows } from "src/tests/rows";
import { expect, test } from "vitest";
import { z } from "zod";

const Listed = z.array(z.looseObject({ id: z.string() }));
const who = { id: "cleo" };

/** What this person sees in the list. */
const list = async (person: TestPerson<typeof resources>) => {
  const response = await askAs(person, "GET", "/tickets");

  return Listed.parse(await response.json());
};

test("the list has the right tickets, with the right fields", async () => {
  // All of them, because everything that is there may come out.
  await putTickets(rows);

  const inTheList = await attackList({
    grant,
    type: "ticket",
    action: "read",
    who,
    rows,
    // The ids that came out.
    ask: async ({ person }) => (await list(person)).map(({ id }) => id),
  });

  const inTheTicket = await attackFields({
    grant,
    type: "ticket",
    action: "read",
    who,
    rows,
    // The object that came out, or `null` when it did not.
    ask: async ({ person, row }) =>
      (await list(person)).find(({ id }) => id === row.id) ?? null,
  });

  expect([...inTheList, ...inTheTicket]).toEqual([]);
});
```

**A route that gives a role** needs `attackGive`. It takes the action that comes first and the roles that the route takes, and `ask` says whether the role is in the table now:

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
    action: "invite",
    who: { id: "cleo" },
    rows: [{ id: "support", name: "Support" }],
    roles: ["lead", "agent"],
    ask: async ({ person, role, row }) => {
      await setRoles("eve", []);
      await askAs(person, "PUT", `/teams/${row.id}/people/eve`, { role });

      return (await loadRights("eve")).held.length > 0;
    },
  });

  expect(problems).toEqual([]);
});
```

**A race** has a test of its own: change a role exactly between the check and the write, for example in a spy on `db.transaction`. Take away one right and not all of them, such as `invite` from a lead who becomes an agent. Without any role both questions say no, and the test is green for a route that forgot one of them.

**A cache, or anything that keeps rights,** needs `stress`: it gives and takes roles while requests run.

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
    // Two people who are in the table of people.
    users: ["bob", "cleo"],
    become: ({ who, person }) => setRoles(who, person.loaded.held),
    ask: async ({ who, row }) => {
      const { status } = await ask(who, "GET", `/tickets/${row.id}`);

      return status === 200;
    },
  });

  expect(problems).toEqual([]);
});
```

An attack is some hundred requests for one object. Raise `testTimeout` before it takes longer than the test runner allows.

**Then break the route on purpose:** take `needs` or the `where` out, and see the test fail. Put it back.

`plant` asks the other way round: would these `rows` show a mistake in the **rules**? It hands wrong rules to your check, and the server keeps the right ones, so the two have to disagree. Say which `actions` the check asks about, or it also names the mistakes in all the others. A mistake that it names mostly needs one more row.

A line that surprises you, such as `admin everywhere could close k1-3`: look at this row in `rows`, and at `describeWhy(grant.with(person.loaded).ticket.close.why(row))`.

A screen: `createTestGrant(resources, { who: { id: "cleo" } })`. The `who` is there for rules with `me`. It has `become(…roles)`, `forget()` for the first second, and `fail()` for no network. Take a role away while it is open: `await act(() => become())`.

## Why?

`describeWhy(rights.ticket.reply.why(ticket)).join("\n")` prints every step. It has your rules and no content, so print the fields of `rights.ticket.reply.needs` next to it when you want to know whose ticket it is. `pnpm exec grant why ada ticket.reply k1` prints the same steps. Never `npx grant`: that is another package.

| It says         | Look at                                                                                |
| --------------- | -------------------------------------------------------------------------------------- |
| `another place` | The role is on another team. Or `inside` does not say how the object gets to this team |
| `not this row`  | The condition with the `-`                                                             |
| `not known`     | A role in the database that the code does not have any more                            |
| `ended`         | `until`                                                                                |
| `forbids`       | A `never`. An admin does not get through either                                        |

## Common mistakes

- **`if (decision.status !== "no")`.** That lets `unknown` in. Ask for `"yes"`.
- **`if (rights.ticket.reply(ticket))`.** An answer is an object, and an object is always true.
- **Somebody moved a ticket into a team where they have no rights.** The route asked about the ticket before the change only. Give `needs` the `changes`.
- **A `select` with a few columns, and then the 500 with `bad object`.** Load the columns in `needs`, or the whole row.
- **An empty list while the rights are loading.** `where()` throws `not loaded` for that. Do not catch it: wait for the rights.
- **`Property 'ticket' does not exist on type 'Rights<NothingRegistered>'`.** `declare module "@priemskiyyy/grant-react"` with `Register` is missing in this program.
- **Text for a moment.** `until` is a `Date` or the milliseconds, and JSON makes a text of a `Date`, so a server sends the milliseconds. Everything with `gte` and `lte` is a number.
- **A role in the database that is a typing mistake.** The type of the column is `HeldOf<typeof resources>["role"]`.
