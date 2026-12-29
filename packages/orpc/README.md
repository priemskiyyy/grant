# @priemskiyyy/grant-orpc

[Grant](https://github.com/priemskiyyy/grant) in [oRPC](https://orpc.dev): a middleware that finds the object, checks it, and hands it on.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-orpc @orpc/server
```

```ts
// src/server/router.ts
import { os } from "@orpc/server";
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { orpc, refusals } from "@priemskiyyy/grant-orpc";
import { eq } from "drizzle-orm";
import type { resources } from "src/resources";
import { db } from "src/server/db";
import { grant } from "src/server/grant";
import { folders } from "src/server/tables";
import { z } from "zod";

/** What your server puts in for every request, from its session. */
export type Context = { person: string | null };

const { needs, rights } = orpc({
  grant,
  who: (context: Context) => context.person,
});

const findFolder = async (id: string) => {
  const [folder] = await db.select().from(folders).where(eq(folders.id, id));

  return folder;
};

const base = os.$context<Context>().errors(refusals<typeof resources>());

export const router = {
  listFolders: base.use(rights).handler(async ({ context }) => {
    const { folder } = context.rights;

    const rows = await db
      .select()
      .from(folders)
      .where(drizzle(folder.read, folders));

    // The rows are right. `pick` leaves out the fields that are not.
    return rows.map((row) => folder.pick(row));
  }),

  removeFolder: base
    .input(z.object({ id: z.string() }))
    .use(needs("folder.delete", ({ input }) => findFolder(input.id)))
    .handler(async ({ context }) => {
      await db.delete(folders).where(eq(folders.id, context.folder.id));
    }),
};
```

`who` gives the id of whoever asks, or `null` for a guest. Take it from the session, and never from what they sent. It is asked several times in a call, so read it from the context, where a middleware put it. A `who` that looks into a session store each time could hear in the middle of a call that the session is over, and Grant would take the rest of it for a guest.

## `needs`

It finds the object, loads the rights, checks, and puts both into the context. Put it behind `.input`, or nobody has checked what they sent, and `input` is `unknown`. When you change `initialInputValidationIndex` in the `$config` of oRPC, your schema may run later than the types say, so leave it as it is. `find` gets everything that an earlier middleware put into the context.

The rights are loaded last, and for every check. An input can be a stream, and whoever sends it decides how long that takes. They would keep a role that somebody took away meanwhile.

With several checks, every one of them has to be true with the rights that were loaded last, also when somebody else asked for it. So the order is up to you, with one exception: an object is as old as its own check. When it can be locked while somebody sends a slow stream, check it in the same `needs` that reads the stream.

| Error                 | `data`                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `NOT_FOUND`           | `{ status: "notFound" }`. It is not there, or this person may not read it. Word for word the same           |
| `FORBIDDEN`           | `{ status: "forbidden", because }`. They may read it, and not do this. With `rule` for a `never`            |
| `SERVICE_UNAVAILABLE` | `{ status: "unavailable" }`. The rights could not be loaded. That is no "no"                                |
| any other error       | The object came without a field that a rule looks at. That is a bug on your server, and nobody should guess |

Without an action `read`, and for `create`, there is nothing to hide, so it is `FORBIDDEN`.

A handler that streams for an hour was checked once, at the beginning. Before each part, ask again with `await grant.for(who)`.

## The client knows why

`refusals` names the errors for oRPC. With one action, the client gets only what that one can say, and the names of its rules:

```ts
import { isDefinedError, safe } from "@orpc/client";
import type { RouterClient } from "@orpc/server";
import type { router } from "src/server/router";

export const removeFolder = async (
  client: RouterClient<typeof router>,
  id: string,
) => {
  const { error } = await safe(client.removeFolder({ id }));

  if (isDefinedError(error) && error.code === "FORBIDDEN") {
    return error.data.because;
  }

  return null;
};
```

A contract needs only the type of the rules, so the browser does not load them because of it:

```ts
import { oc } from "@orpc/contract";
import { refusals } from "@priemskiyyy/grant-orpc";
import type { resources } from "src/resources";
import { z } from "zod";

export const contract = {
  removeFolder: oc
    .errors(refusals<typeof resources, "folder.delete">())
    .input(z.object({ id: z.string() })),
};
```

Name the same action in the contract and in `needs`. Nobody can compare the two, and the client believes the contract.

`needs` stands behind `implement(contract)` in the same way. Without `refusals` the errors are the same, and only the types do not know them.

## A change

```ts
import { os } from "@orpc/server";
import { orpc } from "@priemskiyyy/grant-orpc";
import { eq } from "drizzle-orm";
import { db } from "src/server/db";
import { grant } from "src/server/grant";
import type { Context } from "src/server/router";
import { TicketChanges } from "src/server/schemas";
import { tickets } from "src/server/tables";
import { z } from "zod";

const { needs } = orpc({ grant, who: ({ person }: Context) => person });

const findTicket = async (id: string) => {
  const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));

  return ticket;
};

export const editTicket = os
  .$context<Context>()
  .input(z.object({ id: z.string(), changes: TicketChanges }))
  .use(
    needs("ticket.edit", ({ input }) => findTicket(input.id), {
      changes: ({ input }) => input.changes,
    }),
  )
  .handler(async ({ context }) => {
    await db
      .update(tickets)
      .set(context.changes)
      .where(eq(tickets.id, context.ticket.id));
  });
```

The ticket has to be allowed as it is and as it will be, or somebody moves it into a team where they have no rights. Every field that changes has to be open to this person. `context.changes` is what was checked, so save that and not the input.

For something new there is no object yet, so `create` takes the input: `needs("ticket.create", ({ input, context }) => ({ ...input, author: context.person ?? "" }))`.

## Another name

The object is in the context under the name of its resource. When your app keeps something else there, the types tell you to give another one, `needs("person.read", find, { as: "found" })`. What the types do not know, a call says, as soon as your app has something under that name. Without that, a rule about people would put whoever was found where your session was, and the next check would ask for the wrong person.

**Two objects have two names.** A procedure that takes a ticket from one folder and puts it into another one needs both: `needs("folder.edit", findFrom, { as: "from" })` and `needs("folder.edit", findInto, { as: "into" })`. Under one name the handler would find only the second one, and do to it what was checked for the first one, so that is a mistake. The same goes for `changes`: when two checks have some, give both of them the same object.

A handler that uses `call` for another procedure, or for its own, can hand on its context. That call starts with its own checks.

**One `orpc()` for the whole app.** Export `needs` and `rights` from one file. Two of them know nothing of each other, and the second one would take the `rights` of the first for something of yours.

## A `GET`

oRPC sends a `POST`, and nobody keeps the answer to that. For a procedure with `method: "GET"`, use the `ResponseHeadersPlugin` of oRPC. A refusal then says `cache-control: no-store`, so that no cache shows it to whoever may see the object. For what you answer yourself, say so yourself.

## Is every procedure closed?

`attack` from `@priemskiyyy/grant/testing` sends everybody to every procedure and compares what happened with your rules. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with oRPC 1.17.4 and later, and not with 2.

## License

MIT
