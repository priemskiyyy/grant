---
title: The rules
description: "Roles, conditions, what is forbidden for everybody, roles that work inside of a team, and fields that not everybody sees."
---

# The rules

A rule is data. There is no function in it, and it asks no database. That is why the same rule can become a query, and why the list never says something else than the check.

```ts
// src/rules.ts
import { me, my, resource } from "@priemskiyyy/grant";

type Order = {
  id: string;
  shop: string;
  customer: string;
  total: number;
  watchers: string[];
  state: "new" | "paid" | "sent";
  /** A moment is a number. */
  deleted: number | null;
  note: string;
};

type Person = { id: string; shops: string[]; limit: number };

export const order = resource<Order, Person>()({
  can: ["create", "read", "edit", "refund", "delete"],
  roles: {
    admin: "everything",
    clerk: ["create", "read", "edit"],
    support: {
      // Both have to hold.
      read: { shop: my("shops"), state: { not: "new" } },
      refund: { total: { lte: my("limit") } },
    },
    customer: {
      create: { customer: me },
      // One of them has to hold.
      read: [{ customer: me }, { watchers: { has: me } }],
    },
  },
  never: {
    edit: { sent: { state: "sent" } },
    refund: { unpaid: { state: "new" } },
    delete: { paid: { state: { in: ["paid", "sent"] } } },
  },
  inside: { shop: "shop" },
  only: { note: { read: ["clerk", "support"], write: ["clerk"] } },
});
```

The first type is your object, and the second one is the person with the facts that your rules look at. Leave the second one out when `id` is all that you need.

## Roles

| A role may have              | Means                                                 |
| ---------------------------- | ----------------------------------------------------- |
| `"everything"`               | Every action in `can`, also those that come later     |
| `["read", "edit"]`           | These, always                                         |
| `{ read: "always" }`         | The same for one                                      |
| `{ read: { customer: me } }` | Only where this holds. Of several fields, all of them |
| `{ read: [{ … }, { … }] }`   | One of them is enough                                 |

`anyone` is a role that everybody has, also a guest. Nobody has to give it to them.

`"everything"` gets every new action by itself. That is right for an admin and dangerous for everybody else.

## Conditions

| Condition                         | Holds when the field                                     |
| --------------------------------- | -------------------------------------------------------- |
| `state: "paid"`                   | is this                                                  |
| `customer: me`                    | is the id of whoever asks                                |
| `shop: my("shops")`               | is this fact of theirs, or one of them when it is a list |
| `state: { not: "new" }`           | is not this. Also a list                                 |
| `state: { in: ["paid", "sent"] }` | is one of them                                           |
| `total: { gte: 10, lte: 100 }`    | is a number from 10 to 100. Also `my("limit")`           |
| `watchers: { has: me }`           | is a list with this in it                                |
| `deleted: null`, `{ not: null }`  | has no value, has one                                    |

`lte` and `gte` take only numbers. A database sorts text in its own way, and then the list and the check would disagree. So keep a moment as a number. A `Date` can only be asked for `null`.

Text is the same only when every letter is the same: `"Ada"` is not `"ada"`. If your Postgres has a collation that sees that in another way, the query does too, and Grant cannot help you there.

## Never

`never` is for everybody, also for an admin, and it wins against every role. Each rule has a name, and the name comes with the answer, so a screen can explain it: `{ status: "no", because: "never", rule: "sent" }`.

A `never` with `{}` forbids an action always.

## A role inside of a team

`inside` says where the id of a parent is. Then a role on that parent works on this object:

```ts
import { resource } from "@priemskiyyy/grant";

type Folder = { id: string; team: string; parents: string[] };

export const folder = resource<Folder>()({
  can: ["read", "rename"],
  roles: { editor: "everything", viewer: ["read"] },
  inside: {
    // A role on the team works on all of its folders.
    team: "team",
    // A role on a folder works on every folder below. `parents` has all of them, not only the next one.
    folder: { has: "parents" },
  },
});
```

It is one step, and it believes the row. When a document says that it is in team B and its folder says team A, Grant follows each of them by itself. So keep such copies the same, in one transaction.

A list of ways is "or". Say which of them is where something **is**, and which is who **else** has it:

```ts
import { resource } from "@priemskiyyy/grant";

type Board = { id: string; team: string; guests: string[] };

export const board = resource<Board>()({
  can: ["read", "draw"],
  roles: { artist: "everything" },
  inside: { team: ["team", { shared: { has: "guests" } }] },
});
```

A role on a guest works on this board like a role on its own team. The difference is what somebody may [hand on](./roles.md#nobody-gives-more-than-they-have), as soon as something can be inside of a board, such as a card. A guest has this board and not every card in it, and a role on the board would work on all of them. So with a role on that team nobody can give one on the board. Without `shared`, nobody can tell the two apart, and Grant gives neither of them.

While nothing can be inside of a board, a guest has all of it, and can hand on what they have. When guests should not do that, make it an action of its own, such as `share`, and ask for both.

## Fields that not everybody sees

`only` says who sees a field, and who changes it. What is not in `only` is seen by everybody who may read the object.

- `read` and `write` are lists of roles. Without `read`, everybody sees it. Without `write`, everybody changes it who may do the action.
- `rights.order.pick(order)` leaves out what this person may not see. The server uses it before it answers.
- `rights.order.edit(order, { fields: ["note"] })` asks for the field as well.
- `rights.order.fields(order)` is for a form: each field is `"hidden"`, `"read"` or `"write"`.

A query cannot leave out a column for some rows only, so use `pick` on every row that a list gives.

## Something new

`create` is asked before there is an object, so it takes a part of one: `rights.order.create({ shop, customer })`. A role on one order gives nothing here, because a new one is not that one. A role on the shop does.

Take the customer from the session, and never from what they sent. The rule `create: { customer: me }` then only says what you did already, and it still protects you on the day when somebody writes a second route.

## Moving something is two questions

Whoever puts a ticket into another team needs the right for it as it is, and for it as it will be:

```ts
import { every } from "@priemskiyyy/grant";
import { grant } from "src/server/grant";
import type { Ticket } from "src/types/Ticket";

export const mayMove = (
  rights: ReturnType<typeof grant.with>,
  ticket: Ticket,
  team: string,
) => every(rights.ticket.edit(ticket), rights.ticket.edit({ ...ticket, team }));
```

`needs` in Hono, oRPC and Effect does it for you when you give it the [`changes`](./server.md#a-change), and `attack` tries it with `moves`.

## Mistakes

A role with an action that is not in `can`, a condition on a field that the object does not have, a number for a text: none of them compile. `new Grant({ resources })` looks at all of it once more, for JavaScript and for rules that came through a cast, and throws a `GrantError` that names the rule.
