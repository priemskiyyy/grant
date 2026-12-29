# @priemskiyyy/grant-hono

[Grant](https://github.com/priemskiyyy/grant) in [Hono](https://hono.dev): a route that finds the object, checks it, and hands it on.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-hono hono
```

```ts
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { hono } from "@priemskiyyy/grant-hono";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "src/server/db";
import { findFolder } from "src/server/find";
import { grant } from "src/server/grant";
import { getPerson } from "src/server/session";
import { folders } from "src/server/tables";

const { needs, rights } = hono({ grant, who: getPerson });

export const app = new Hono()
  .get("/folders", rights, async (context) => {
    const { folder } = context.get("rights");

    const rows = await db
      .select()
      .from(folders)
      .where(drizzle(folder.read, folders));

    // The rows are right. `pick` leaves out the fields that are not.
    return context.json(rows.map((row) => folder.pick(row)));
  })
  .get("/folders/:id", needs("folder.read", findFolder), (context) =>
    context.json(context.get("rights").folder.pick(context.get("folder"))),
  )
  .delete(
    "/folders/:id",
    needs("folder.delete", findFolder),
    async (context) => {
      await db.delete(folders).where(eq(folders.id, context.get("folder").id));

      return context.json({ status: "ok" });
    },
  );
```

`who` gives the id of whoever asks, or `null` for a guest. Take it from the session, and never from what they sent. It is asked several times in a request, so read it from the context, where a middleware put it. A `who` that looks into a session store each time could hear in the middle of a request that the session is over, and Grant would take the rest of it for a guest. `findFolder` gets the context, and gives the object or nothing.

## `needs`

It finds the object, loads the rights, checks, and hands both on. The rights are loaded once for a request, however many checks there are. With a body, they are loaded for every check.

They are loaded last. Whoever sends a body decides how long that takes, and would keep a role that somebody took away meanwhile. So read the body in `changes`, in `find`, or in a validator in front of `needs`. What a route reads behind the last `needs` came later than the rights.

With several checks, every one of them has to be true with the rights that were loaded last, also when somebody else asked for it. So the order is up to you, with one exception: an object is as old as its own check. When it can be locked while somebody sends a slow body, check it in the same `needs` that reads the body.

A route that streams for an hour was checked once, at the beginning. Before each part, ask again with `await grant.for(who)`, because `needs` and `rights` say what this request has heard already.

| Answer | When                                                                                                        |
| ------ | ----------------------------------------------------------------------------------------------------------- |
| 404    | `{ status: "notFound" }`. It is not there, or this person may not read it. Word for word the same           |
| 403    | `{ status: "forbidden", because }`. They may read it, and not do this. With `rule` for a `never`            |
| 503    | `{ status: "unavailable" }`. The rights could not be loaded. That is no "no"                                |
| throws | The object came without a field that a rule looks at. That is a bug on your server, and nobody should guess |

No cache keeps a refusal. `Refusal` is the type of all of them, and the client of Hono knows which one a route can give, with the names of your rules.

Without an action `read`, and for `create`, there is nothing to hide, so it is a 403.

## Something new

There is no object yet, so `create` takes what they sent, through your schema. The author comes from the session:

```ts
import { hono } from "@priemskiyyy/grant-hono";
import { Hono } from "hono";
import { grant } from "src/server/grant";
import { NewTicket } from "src/server/schemas";
import { getPerson } from "src/server/session";

const { needs } = hono({ grant, who: getPerson });

export const app = new Hono().post(
  "/tickets",
  needs("ticket.create", async (context) => ({
    ...NewTicket.parse(await context.req.json()),
    author: getPerson(context) ?? "",
  })),
  (context) => context.json({ title: context.get("ticket").title }),
);
```

## A change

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

export const app = new Hono().patch(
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

The ticket has to be allowed as it is and as it will be, or somebody moves it into a team where they have no rights. Every field that changes has to be open to this person. What the route gets as `changes` is what was checked, so save that and not the body.

Your schema comes first. What it lets through is what the rules see. What it refuses is an error that your `onError` turns into a 400, and without one Hono says 500. Either way that happens before anybody was asked about the object, so it tells nobody what is there.

`changes` is what somebody sent. What the route does by itself, such as closing a ticket, is no change: with `never: { close: { closed: { state: "closed" } } }` it would refuse itself, because the ticket is closed after it.

## Another name

The route finds the object under the name of its resource. When your app keeps something else there, the types and the first request tell you to give another one:

```ts
import { hono } from "@priemskiyyy/grant-hono";
import { Hono, type Context } from "hono";
import { findTeam } from "src/server/find";
import { grant } from "src/server/grant";
import type { Team } from "src/types/Team";

// Your session keeps the team of whoever asks.
type Env = { Variables: { person: { id: string }; team: Team } };

const { needs } = hono({
  grant,
  who: (context: Context<Env>) => context.get("person").id,
});

export const app = new Hono<Env>().get(
  "/teams/:id",
  needs("team.read", findTeam, { as: "found" }),
  (context) => context.json(context.get("found")),
);
```

Without that, a rule about people would put whoever was found where your session was, and the next check would ask for the wrong person.

The types can only warn about what is in your `Env`. With a plain `Context`, a request says it, as soon as your app has something under that name.

**Two objects have two names.** A route that takes a ticket from one folder and puts it into another one needs both: `needs("folder.edit", findFrom, { as: "from" })` and `needs("folder.edit", findInto, { as: "into" })`. Under one name the route would find only the second one, and do to it what was checked for the first one, so that is a mistake. The same goes for `changes`: when two checks have some, read them once, in a middleware in front of both that puts them under a name of your `Env`.

**One `hono()` for the whole app.** Export `needs` and `rights` from one file. Two of them know nothing of each other, and the second one would take the `rights` of the first for a variable of yours.

## Is every route closed?

`attack` from `@priemskiyyy/grant/testing` sends everybody to every route and compares what happened with your rules. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with Hono 4.10 and later, and with Hono 5.

## License

MIT
