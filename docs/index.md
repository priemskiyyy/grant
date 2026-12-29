---
title: What Grant is
description: "Who may do what, and why not: rules written once as data, and asked by the server, the query of a list and the button."
---

# What Grant is

**Who may do what, and why not.** The rules are written once, as data. The server, the query of a list and the button ask the same ones, so they cannot disagree. A "no" comes with its reason.

> This is the first version. Somebody saw a role disappear on an iPhone and on an Android phone. [What was checked](./verification.md).

```ts
import { Grant, me, resource } from "@priemskiyyy/grant";

type Ticket = {
  id: string;
  team: string;
  assignee: string | null;
  isClosed: boolean;
};

const grant = new Grant({
  resources: {
    ticket: resource<Ticket>()({
      can: ["read", "reply"],
      roles: { agent: { read: "always", reply: { assignee: me } } },
      never: { reply: { closed: { isClosed: true } } },
      inside: { team: "team" },
    }),
  },
});

const rights = grant.with({
  who: { id: "ada" },
  held: [{ role: "agent", on: { type: "team", id: "support" } }],
});

const ticket: Ticket = {
  id: "k1",
  team: "support",
  assignee: "ada",
  isClosed: false,
};

rights.ticket.reply(ticket); // { status: "yes" }
rights.ticket.reply({ ...ticket, assignee: "bob" }); // { status: "no", because: "row" }
rights.ticket.reply({ ...ticket, isClosed: true }); // { status: "no", because: "never", rule: "closed" }
```

## When you need it

| You want                                                     | Look at                                                                   |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| One place where it says who may do what                      | [The rules](./rules.md)                                                   |
| A reason that a person can read, and not only a dark button  | [The answers](./answers.md)                                               |
| Roles for one team or for one folder, or for a week          | [Who has what](./roles.md)                                                |
| Roles that a customer puts together                          | [A role that a customer builds](./roles.md#a-role-that-a-customer-builds) |
| A list with only what somebody may see, made by the database | [Lists](./server.md#a-list)                                               |
| A button that goes away when the role does, without a reload | [How a change gets to the screen](./changes.md)                           |
| To know whether your routes are really closed, also old ones | [`attack`](./testing.md#attack-your-server)                               |
| To hear in a review that somebody may do more than before    | [A lock](./testing.md#a-lock-for-the-review)                              |

## When you do not

- **Two roles and three buttons.** An `if` is fine, until the first list has to leave something out.
- **Rights that follow long chains of objects,** such as "whoever may see the folder in which the document lies that this comment belongs to". Grant looks at one row and at its parents by their ids. A chain is a job for something like Zanzibar.
- **Signing people in.** Grant begins when you know who is asking.
- **Flags and plans.** Whether a feature is on is another question than whether this person may use it.

## What it promises

1. The query of a list finds exactly the rows that the check says `yes` to.
2. Nobody who was given nothing may do anything, but for what `anyone` may.
3. One more role never takes a right away.
4. Nobody can hand on more than they have. A role that looks at a fact, such as `my("shops")`, gives everybody what their own facts allow.
5. After a newer answer about somebody, an older one is not heard.
6. A failure is never a yes, and never a no. It is `unknown`.
7. Hono, oRPC and Effect say the same to everybody.

Each of them is a law with random rules, random people and random rows. [How that is done](./verification.md).

## Closed when in doubt

A role that the code does not know gives nothing. A fact that is missing gives nothing, and where a `never` looks at it, it forbids. An object without a field that a rule needs is `unknown`, and a server refuses then.

And the one thing that Grant cannot do for you: **a hidden button protects nothing.** Whoever wants to can send the request without your page. So the server asks again, every time.
