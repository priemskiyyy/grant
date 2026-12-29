---
title: The screen
description: "A button that knows whether and why not, the first second of an app, no network, and one screen in every state."
---

# The screen

Say once which rules your app has, put the provider around it, and ask:

```tsx
import { useRights } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Ticket } from "src/types/Ticket";
import { explain } from "src/web/explain";
import { match } from "ts-pattern";

export const CloseButton = ({ ticket }: { ticket: Ticket }) => {
  const decision = useRights((rights) => rights.ticket.close(ticket));

  return match(decision)
    .with({ status: "yes" }, () => <Button>Close</Button>)
    .with({ status: "unknown" }, () => <Button isLoading>Close</Button>)
    .with({ status: "no", because: "never" }, () => <p>{explain(decision)}</p>)
    .with({ status: "no" }, () => null)
    .exhaustive();
};
```

[`@priemskiyyy/grant-react`](./packages/react.md) has the provider, `Can`, a page that the server draws, and React Native. The other three have the same names, and give what is usual there:

| Package                                             | `useRights((rights) => rights.ticket.close(ticket))` is |
| --------------------------------------------------- | ------------------------------------------------------- |
| [`@priemskiyyy/grant-react`](./packages/react.md)   | the answer                                              |
| [`@priemskiyyy/grant-vue`](./packages/vue.md)       | a computed ref: `decision.value.status`                 |
| [`@priemskiyyy/grant-solid`](./packages/solid.md)   | an accessor: `decision().status`                        |
| [`@priemskiyyy/grant-svelte`](./packages/svelte.md) | an object with a rune in it: `decision.current.status`  |

## Without a framework

`select` is one answer as a value of its own, with `get` and `subscribe`. Whoever listens hears only when that answer says something else:

```ts
import { select } from "@priemskiyyy/grant";
import type { Folder } from "src/types/Folder";
import { grant } from "src/web/grant";

/** Gives back how to stop. */
export const follow = (button: HTMLButtonElement, folder: Folder) => {
  const decision = select(grant.rights, (rights) =>
    rights.folder.delete(folder),
  );

  const draw = () => {
    button.disabled = decision.get().status !== "yes";
  };

  draw();

  return decision.subscribe(draw);
};
```

Both functions can be handed on without the object.

In a browser, that is all that a binding for another framework needs. A server is something else: a Grant in one of its modules belongs to all requests at once. There a binding draws what `grant.blank()` says, or `grant.with(loaded)`, and listens to nothing. The browser starts with the same, and follows the Grant when its page is awake.

## Hide it, or make it grey?

- **Hide** what they can never do. A viewer does not need to see that there is a button for editors.
- **Grey, with the reason,** when it depends on this one object, or on now: it is closed, it is locked, it belongs to somebody else. Whoever knows the button would look for it.
- **Wait** while it is `unknown`. Nothing should jump when the rights arrive.

`because` tells you which of these it is. `role` is the first, `row` and `never` are the second.

## The first second

Before the rights are there, every answer is `unknown`. Two ways to have none of that:

```ts
import type { AdapterAnswer } from "@priemskiyyy/grant";
import type { resources } from "src/resources";
import { grant } from "src/web/grant";

type Rights = AdapterAnswer<typeof resources>;

/** What the server put into its page, or what the phone kept from yesterday. */
export const start = (who: string, loaded: Rights) =>
  grant.start({ who, loaded });
```

It is shown until something newer comes. To keep it on a phone, keep the whole answer of your server: the roles, the `revision`, and `who` with every fact. `grant.diagnostics` has only the id, and with the same `revision` nothing would bring the facts back.

What was kept yesterday may be wrong today. That is fine for a button, because the server asks again. When you keep it, keep it for one person, and throw it away when they sign out.

## Without a network

The rights that were known stay, and `grant.status` says `failed`. Grant tries again by itself, slower each time, and at once when [something](./packages/http.md#when-it-loads-again) says that the network is back.

## Somebody else signs in

```ts
import { grant } from "src/web/grant";

export const signIn = (who: string) => grant.start({ who });
export const signOut = () => grant.start({ who: null });
```

At that moment everything of the person before is `unknown`, also what is still on its way. Nobody sees the buttons of somebody else.

**In another tab,** the browser sends the new cookie from every tab, also from the old one, which still shows what Ada had open. An answer about Bob is refused there. `grant.status` is `failed`, and Ada's rights stay until your app starts Bob in that tab as well, or loads the page again. The server refuses what she may not do in either case.

## Forms

```tsx
import { useRights } from "@priemskiyyy/grant-react";
import type { Ticket } from "src/types/Ticket";
import { match } from "ts-pattern";

export const NoteField = ({ ticket }: { ticket: Ticket }) => {
  const access = useRights((rights) => rights.ticket.fields(ticket).note);

  return match(access)
    .with("hidden", () => null)
    .with("read", () => <p>{ticket.note}</p>)
    .with("write", () => <textarea defaultValue={ticket.note} />)
    .exhaustive();
};
```

Whether they may change the ticket at all is `rights.ticket.edit(ticket)`. `fields` only says what is in the form then.

## Every state on one page

A story or a test needs no server. `createTestGrant` has every state that a screen can be in:

```ts
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { resources } from "src/resources";

const { grant, become, forget, fail } = createTestGrant(resources);

forget(); // the first second
await become({ role: "agent", on: { type: "team", id: "support" } });
await become(); // the role was taken away while the screen was open
await fail(); // no network, and what was known stays

export { grant };
```

The [devtools](./packages/devtools.md) do it in the running app: "see it as a viewer", and every answer with its reason.
