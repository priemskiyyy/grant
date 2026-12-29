---
title: How a change gets to the screen
description: "From the row in the database to the button that goes away: one door for changes, a number that counts them, and a word to the open screens."
---

# How a change gets to the screen

Somebody takes a role away. A second later the button is gone from a screen that was open the whole time.

1. **One transaction** changes the role and raises the `revision` of this person.
2. **After it,** your server says "something changed" to the channel of this person. It says nothing else.
3. **The screen** loads the rights again, and Grant tells every button whose answer is another one.

Nobody sends the rights themselves in step 2. A message can get lost, come twice, or come in the wrong order, and a list of roles in it would be a second truth.

## One door for every change

```ts
// src/server/changeRoles.ts
import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "src/server/db";
import { news } from "src/server/news";
import { people } from "src/server/tables";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const changeRoles = async <Result>(
  person: string,
  change: (tx: Transaction) => Promise<Result>,
  /** Who does it, when `change` asks for their rights. */
  { by = person }: { by?: string } = {},
) => {
  const result = await db.transaction(async (tx) => {
    // First, so that two changes come one after the other. Always in the same order, or two people who change each other wait for ever.
    await tx
      .select({ id: people.id })
      .from(people)
      .where(inArray(people.id, [person, by]))
      .orderBy(asc(people.id))
      .for("update");

    await tx
      .update(people)
      .set({ revision: sql`${people.revision} + 1` })
      .where(eq(people.id, person));

    return change(tx);
  });

  // Not before it is in the database, or the screen loads the old roles again.
  news.tell(`rights:${person}`);

  return result;
};
```

Everything that changes what somebody may do goes through it: a role, a fact, a custom role that ten people hold. Somebody who deletes a row by hand forgets the number, and then an open screen can keep the old answer.

**Ask inside of the door, too.** "May I take this role away" is about two people as they are now: the one who loses it, and you. When you ask before the transaction, somebody else can change one of them in between. Then you delete a role that nobody asked about, or you give one back to yourself that was just taken from you. Inside of `change` nobody else writes to these two:

```ts
import { every } from "@priemskiyyy/grant";
import { and, eq } from "drizzle-orm";
import { changeRoles } from "src/server/changeRoles";
import { grant } from "src/server/grant";
import { loadRights } from "src/server/loadRights";
import { roles } from "src/server/tables";
import type { Role } from "src/types/Role";
import type { Team } from "src/types/Team";

/** Nobody takes a role away that they could not give. */
export const removeFromTeam = (by: string, person: string, team: Team) =>
  changeRoles(
    person,
    async (tx) => {
      // The rights of this moment, and not those of the request.
      const { invite, give } = grant.with(await loadRights(by, tx)).team;
      const place: Role["on"] = { type: "team", id: team.id };
      const here = and(eq(roles.person, person), eq(roles.place, place));
      const held = await tx.select().from(roles).where(here);

      const answer = every(
        invite(team),
        ...held.map(({ role }) => give(role, team)),
      );

      if (answer.status === "yes") {
        await tx.delete(roles).where(here);
      }

      return answer;
    },
    { by },
  );
```

Load them with `tx` and not with `grant.for(by)`. That goes through the adapter, over another connection, and sees what was there before. With one connection only, as in PGlite, it waits for the transaction that it is in, for ever.

The route still asks before that, with [`needs`](./server.md#a-route). It has the right answer for everybody who never could.

## How the screen hears of it

| What you have                                              | What to take                                                     | How late it is           |
| ---------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------ |
| Nothing                                                    | `wake()` and `every(60_000)`                                     | A minute, or a look away |
| Realtime: Centrifugo, Pusher, Ably, Server-Sent Events ... | [`simulcast(realtime, …)`](./packages/simulcast.md) and `wake()` | At once                  |
| React Native                                               | `foreground(AppState)` next to the others                        | When they come back      |

Take `wake()` in any case. A laptop that was closed has heard nothing.

`listen` is a function that calls `changed`, so [your own](./packages/http.md#when-it-loads-again) is ten lines.

## Without an HTTP route

Where your rights come from is a function too. `testAdapter` tells you whether yours keeps its promises:

```ts
import { Grant, type Adapter } from "@priemskiyyy/grant";
import { resources } from "src/resources";
import { loadRights } from "src/server/loadRights";
import { news } from "src/server/news";

const adapter: Adapter<typeof resources> = {
  load: ({ who }) => loadRights(who),
  listen: ({ who, changed }) => news.listen(`rights:${who}`, changed),
};

export const grant = new Grant({ resources, adapter });
```

When `load` cannot say it, throw. An empty list of roles is an answer, and it would take everything away from somebody whose database was slow.

## When your own code throws

A listener that throws stops nobody: the others hear the news, and no answer changes. Give Grant an `onError`, and you hear of it:

```ts
import { Grant } from "@priemskiyyy/grant";
import { resources } from "src/resources";
import { loadRights } from "src/server/loadRights";

export const grant = new Grant({
  resources,
  adapter: { load: ({ who }) => loadRights(who) },
  onError: (error) => console.error("Something around Grant failed.", error),
});
```

It also hears of a listener that is `async` and fails later. Without it, such a mistake is an error that nobody caught: a browser logs it, and a Node process ends. A load that failed is not in there. `for` answers with it, and in an app it is in `grant.status`.

## What Grant takes care of

- **An older answer** that arrives late is thrown away. The `revision` says which one is older.
- **A hundred changes** together are one load at the beginning and one at the end, with [`http`](./packages/http.md). An adapter of your own is asked once for each `changed`.
- **A failure** changes nothing on the screen. Grant asks again.
- **A role with `until`** ends by itself, without the server.
- **Another person** signs in while an answer is on its way: it is not heard.

The server needs none of this. It loads the rights for each request.
