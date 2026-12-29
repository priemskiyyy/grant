---
title: The answers
description: "Yes, no with a reason, or unknown. What each reason means, how to explain it, and how to ask in other ways."
---

# The answers

```ts
// src/web/explain.ts
import { createExplain } from "@priemskiyyy/grant";
import type { resources } from "src/resources";

export const explain = createExplain<typeof resources>({
  rights: () => "One moment",
  fields: ({ fields }) => `Nobody loaded ${fields.join(" and ")}`,
  role: ({ needs }) => `Only for ${needs.join(" or ")}`,
  row: () => "This one is not yours",
  field: ({ fields }) => `Not ${fields.join(" and ")}`,
  never: {
    closed: () => "It is closed",
    open: () => "Close it first",
    locked: () => "It is locked",
  },
});
```

`explain(rights.ticket.close(ticket))` is a sentence for people, for the answer of every action. For a yes it is the empty text, because there is nothing to explain. A button of yours that takes any of these answers asks for a `DecisionOf<typeof resources>`.

There is one word for each `because`, and one for each name under `never`. When somebody adds a `never`, this does not compile until there are words for it. Each is a function that is asked every time, so with `() => t("closed")` it speaks the language of now.

Where a yes, a no and an unknown are drawn differently, `match` over the answer does it, [as on a screen](./screen.md).

| Answer              | Means                                                                   | On a screen            | On a server |
| ------------------- | ----------------------------------------------------------------------- | ---------------------- | ----------- |
| `yes`               | They may                                                                | The button             | Do it       |
| `unknown`, `rights` | Nobody knows yet, or nobody could be asked                              | Wait                   | 503         |
| `unknown`, `fields` | The object came without a field that a rule looks at. `fields` names it | A bug, so say so       | A bug, 500  |
| `no`, `role`        | No role of theirs does this here. `needs` has the roles that do         | Mostly nothing         | 403 or 404  |
| `no`, `row`         | A role of theirs does this here, and not to this one                    | A dark button          | 403 or 404  |
| `no`, `never`       | It is forbidden for everybody. `rule` is its name                       | A dark button, and why | 403         |
| `no`, `field`       | They may do it, and not to these `fields`                               | A field that is grey   | 403         |

**`unknown` is not no.** A screen that takes it for a no shows an empty page in the first second of every start. Without it, a `select` that forgot `isLocked` would walk past the rule about locked folders.

A server tells nobody `needs`. Which roles there are is nobody's business who may not even look. [What a server says](./server.md#what-a-server-says).

## Other ways to ask

```ts
import { grant } from "src/server/grant";
import type { Ticket } from "src/types/Ticket";

const rights = grant.with({
  who: { id: "eve" },
  held: [{ role: "customer", on: "everywhere" }],
});

const ticket: Ticket = {
  id: "k1",
  title: "Hello",
  team: "support",
  author: "eve",
  assignee: "cleo",
  state: "open",
  note: "She asked twice.",
};

// For a menu, without an object: is there anything at all that they may do this to?
rights.ticket.create.ever(); // { status: "yes" }
rights.ticket.delete.ever(); // { status: "no" }

// Before there is one.
rights.ticket.create({ author: "ada" }); // { status: "no", because: "row" }

// Without what they may not see.
rights.ticket.pick(ticket); // { id: "k1", title: "Hello", team: "support", author: "eve", assignee: "cleo", state: "open" }

// For a form.
rights.ticket.fields(ticket).note; // "hidden"
rights.ticket.fields(ticket).title; // "write"

// What an object has to have before somebody asks this.
rights.ticket.reply.needs; // ["assignee", "state", "team", "id"]
```

`fields` speaks of `only` alone. Eve changes no title, because she may not `edit`. So ask both: the action for the form, and `fields` for what is in it.

## Several in one

`every` needs all of them. `some` needs one. Both keep the reason:

```ts
import { every, some } from "@priemskiyyy/grant";
import type { grant } from "src/server/grant";
import type { Folder } from "src/types/Folder";

type Rights = ReturnType<typeof grant.with>;

export const mayInvite = (rights: Rights, folder: Folder) =>
  every(rights.folder.share(folder), rights.folder.give("editor", folder));

export const mayOpenMenu = (rights: Rights, folder: Folder) =>
  some(rights.folder.rename(folder), rights.folder.delete(folder));
```

An `unknown` in `every` stays unknown, unless one of the others is a no already.

A list alone does not compile in either of them. `every(...answers)` with nothing in the list would be a yes, although nobody was asked. Put a question of its own in front: `every(rights.team.invite(team), ...answers)`.

## Why?

"I cannot delete this folder, and I am an admin." `why` has every step:

```ts
import { describeWhy } from "@priemskiyyy/grant";
import { grant } from "src/server/grant";
import type { Folder } from "src/types/Folder";

const folder: Folder = {
  id: "f1",
  name: "Contracts",
  team: "support",
  owner: "bob",
  isLocked: true,
};

const rights = grant.with({
  who: { id: "ada" },
  held: [
    { role: "admin", on: "everywhere" },
    { role: "viewer", on: { type: "team", id: "sales" } },
  ],
});

console.log(describeWhy(rights.folder.delete.why(folder)).join("\n"));
```

```text
no, never locked, for ada
admin everywhere: yes
viewer on team sales: not this action
never locked: forbids
  + isLocked is true
```

`+` holds and `-` does not. It has your rules and no content of the object, so it can go into a log. When you want to see the object, print the fields next to it that the rules look at: `rights.folder.delete.needs` has their names, with the `id`, because a role can be on one folder. On your machine the [`grant` command](./packages/cli.md) says the same, and in the app the [devtools](./packages/devtools.md) do.

It names your roles and rules. Show it to your own people, and not to everybody who gets a no.
