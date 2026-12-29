---
title: Who has what
description: "Roles in your own tables: for everything or for one team, for a week, or put together by a customer. And who may hand them out."
---

# Who has what

Grant keeps no roles. They are in your database, and you tell it:

```ts
import type { HeldOf } from "@priemskiyyy/grant";
import type { resources } from "src/resources";

export const held: HeldOf<typeof resources>[] = [
  { role: "agent", on: { type: "team", id: "support" } },
  {
    role: "editor",
    on: { type: "folder", id: "f1" },
    until: 1_800_000_000_000,
  },
  { role: { name: "Reader", can: ["folder.read"] }, on: "everywhere" },
];
```

`HeldOf` knows the names of your roles, your places and your actions, so a typing mistake does not get into your database. A role goes on something that has it, or that is a parent of something that has it: `agent` on a team, because tickets are inside of teams.

## In your database

One row for each role in each place, and one number for each person:

```ts
// src/server/tables.ts
import type { HeldOf } from "@priemskiyyy/grant";
import {
  bigint,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";
import type { resources } from "src/resources";

type Role = HeldOf<typeof resources>;

export const people = pgTable("people", {
  id: text().primaryKey(),
  revision: integer().notNull().default(1),
});

export const roles = pgTable(
  "roles",
  {
    person: text()
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    role: jsonb().$type<Role["role"]>().notNull(),
    place: jsonb().$type<Role["on"]>().notNull(),
    until: bigint({ mode: "number" }),
  },
  ({ person, role, place }) => [primaryKey({ columns: [person, role, place] })],
);
```

**Write `"everywhere"` in full.** In a table where an empty place means everywhere, the bug that forgets the place makes an admin of everything. Here it is an error.

```ts
import type { AdapterAnswer, Held } from "@priemskiyyy/grant";
import { eq } from "drizzle-orm";
import type { resources } from "src/resources";
import { db } from "src/server/db";
import { people, roles } from "src/server/tables";

export const loadRights = async (
  who: string,
  // Inside of a transaction, hand that one in.
  from: Pick<typeof db, "select"> = db,
): Promise<AdapterAnswer<typeof resources>> => {
  // One query, so that the revision and the roles are from the same moment.
  const rows = await from
    .select({ revision: people.revision, held: roles })
    .from(people)
    .leftJoin(roles, eq(roles.person, people.id))
    .where(eq(people.id, who));

  const [first] = rows;

  if (first === undefined) {
    throw new Error("Nobody has this id.");
  }

  return {
    revision: first.revision,
    who: { id: who },
    held: rows.flatMap(({ held }): Held[] => {
      // Somebody without a role comes back as one row with nothing in it.
      if (held === null) {
        return [];
      }

      const { role, place, until } = held;

      return [{ role, on: place, until }];
    }),
  };
};
```

Facts for your rules, such as `my("shops")`, belong into `who`. A list with a null in it counts as a fact that nobody knows: a role gives nothing because of it, and a `never` forbids. So is a fact that is null. In Postgres, `array_agg` over a left join gives `[null]` for somebody who has none, and null when you filter it. You want the empty list: `coalesce(array_agg(shop) filter (where shop is not null), '{}')`.

A list that comes as text, such as `{red,blue}` or `["red"]`, is a fact that nobody knows, too. `pg` gives you the array of an enum like that. Cast it in the query, `array_agg(kind::text)`, or read it before you hand it over.

### The revision

Two answers can overtake each other on the way. Grant keeps the one with the higher `revision`, and never goes back. So it has to go up with **every** change of what somebody may do: a role, `until`, a fact, a custom role that they hold.

Have one door for it. [`changeRoles`](./changes.md#one-door-for-every-change) counts and tells the open screens.

A moment in milliseconds is no good revision, because two servers have two clocks. A counter on the row of the person is.

**It never starts over.** After a backup was put back, the counters are lower than the ones that open screens have seen, and those screens stay as they were until somebody signs in again. So raise all of them after a restore, far above what they can have been: `update people set revision = revision + 1000000`. Your server is right either way, because it reads the table.

## For a week

`until` is a moment: a `Date`, or its milliseconds. After it, the role gives nothing, also when nobody loads anything again: Grant sets an alarm, and the button goes away by itself.

A screen compares it with the clock of its own device. Where that clock is wrong, a button stays too long or goes too early. Your server compares it with its own clock, and decides either way.

So a column with a date goes in as it is, wherever you hand roles to Grant: in `grant.with`, in what an adapter answers, and in `give`. What comes out of Grant, such as in `grant.diagnostics`, is always the number.

**What goes over the network has to be the number.** JSON makes a text of a `Date`, and a text is an end that nobody can read. Then none of the rights of this person are loaded, and every answer is `unknown`. So a server that answers with roles sends `until?.getTime() ?? null`. `HeldOf` is what you write down, and there `until` is a number for the same reason.

`null` is the way of a database to say that there is no end, and Grant takes it for that.

One mistake gets through: `JSON.stringify` makes `null` out of `NaN`. A server that computes an end from a date that it could not read, and sends that as JSON, gives the role for ever. So let the database say when a role ends, and do not compute it on the way.

## A role that a customer builds

It has a name and a list of actions, and your code needs to know nothing about it:

```ts
import type { CustomRole } from "@priemskiyyy/grant";

export const night: CustomRole<"ticket.read" | "ticket.reply"> = {
  name: "Night shift",
  can: ["ticket.read", "ticket.reply"],
};
```

`grant.list()` has every resource with its actions, for the page where somebody ticks the boxes. A custom role has no conditions, and it opens no field of `only`. What `never` forbids stays forbidden.

## Nobody gives more than they have

Whether somebody may invite at all is an action of yours, such as `share`. Whether they would give more than they have is a question for `give`:

```ts
import { every } from "@priemskiyyy/grant";
import { grant } from "src/server/grant";
import type { Folder } from "src/types/Folder";

const folder: Folder = {
  id: "f1",
  name: "Contracts",
  team: "support",
  owner: "bob",
  isLocked: false,
};

const rights = grant.with({
  who: { id: "cleo" },
  held: [{ role: "viewer", on: { type: "team", id: "support" } }],
});

rights.folder.give("viewer", folder); // { status: "yes" }
rights.folder.give("editor", folder); // { status: "no", because: "more than yours", actions: ["folder.rename", "folder.share", "folder.delete"] }
every(rights.folder.share(folder), rights.folder.give("viewer", folder)); // { status: "no", because: "role", needs: ["admin", "editor", "lead"] }
```

Always ask both. It also takes a custom role, `"everywhere"`, and `{ until }`: whoever has a role for a week gives it for a week at most. [`attackGive`](./testing.md#giving-a-role) asks your server whether it does.

- **Giving to yourself is a yes,** when you have as much already. Somebody who is thrown out of the team tomorrow could keep a role on one folder that way. Whether that is fine is up to you, and your route knows who gets it.
- **A role that the code no longer has** can be given by nobody, not even by an admin. So a route that asks `give` before it takes a role away does not get rid of an old one. Clean those up in a migration: [`unknown`](#when-the-code-changes) finds them.

**In a folder inside of a folder** it depends on what a folder knows. With `inside: { folder: { has: "parents" } }` and all that is above it in `parents`, a role on the upper one can be given on the lower one. With `inside: { folder: "parent" }` it cannot. That is one step, so a role on the upper folder does not reach what is in the lower one, and the new role would.

**Everything in there counts,** and not only the folder. A role on the folder works on every ticket in it. So whoever has only the team of the folder may give one when the rules say that all of those tickets are in the same team. Grant does not look at the tickets, and says no when the rules leave it open:

| The rules                                                                   | A role on the team gives one on the folder                                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Folder and ticket both have `inside: { team: "team" }`, with the same field | Yes                                                                                                     |
| The ticket has no way to a team                                             | No. Your own role stops at the folder, and the new one does not                                         |
| One of them has several ways, such as `["team", "sharedWith"]`              | No. A folder that is shared with you can have tickets that are not                                      |
| The same, and it says so: `["team", { shared: "sharedWith" }]`              | Yes for the team that it is in, and no for the one that it is shared with                               |
| A list of teams, and a team can be in a team                                | Yes. `has` is for **everything** around something, so a ticket has all of the teams that its folder has |
| A list of teams, and no team is in a team                                   | No. Then it is in several teams at once, and each ticket has its own                                    |

A role on the folder itself, or everywhere, is enough in all of them.

A role that looks at a fact, such as `my("limit")`, gives whoever gets it what their own facts allow. That may be more than yours do.

**Taking a role away is a question too,** and there Grant has no opinion. The example app lets nobody take away a role that they could not give, and [asks inside of the transaction](./changes.md#one-door-for-every-change).

## When the code changes

A role that is in the database and no longer in the code gives nothing. That is the safe side, and it is quiet, so look for it:

```ts
import { grant } from "src/server/grant";
import { loadHeld } from "src/server/loadRights";

export const lost = grant.unknown(await loadHeld());
```

`grant unknown` in the [command](./packages/cli.md) does it before a release. An app on a phone may be a year old, and it does the same with a role that came later: it gives nothing, and nothing breaks.
