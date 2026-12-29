# @priemskiyyy/grant-simulcast

Somebody takes a role away, and the button is gone from every open screen. [Grant](https://github.com/priemskiyyy/grant) hears it through [Simulcast](https://github.com/priemskiyyy/simulcast), over any of its providers.

```sh
pnpm add @priemskiyyy/grant-simulcast @priemskiyyy/grant @priemskiyyy/simulcast
```

```ts
import { Grant } from "@priemskiyyy/grant";
import { http, wake } from "@priemskiyyy/grant-http";
import { simulcast } from "@priemskiyyy/grant-simulcast";
import { resources } from "src/resources";
import { realtime } from "src/web/realtime";

export const grant = new Grant({
  resources,
  adapter: http({
    url: "/api/rights",
    listen: [
      simulcast(realtime, { channel: (who) => `rights:${who}` }),
      wake(),
    ],
  }),
});
```

`realtime` is the client that your app has already. With an adapter of your own it is its `listen`:

```ts
import type { Adapter } from "@priemskiyyy/grant";
import { simulcast } from "@priemskiyyy/grant-simulcast";
import type { resources } from "src/resources";
import { loadRights } from "src/server/loadRights";
import { realtime } from "src/web/realtime";

export const adapter: Adapter<typeof resources> = {
  load: ({ who }) => loadRights(who),
  listen: simulcast(realtime, { channel: (who) => `rights:${who}` }),
};
```

## What your server says

Anything at all, to the channel of this person, **after** the change is in the database:

```ts
import { and, eq } from "drizzle-orm";
import { changeRoles } from "src/server/changeRoles";
import { roles } from "src/server/tables";

/** `changeRoles` is a transaction, and then one message to `rights:` and the person. */
export const removeFrom = (person: string, folder: string) =>
  changeRoles(person, (tx) =>
    tx
      .delete(roles)
      .where(
        and(
          eq(roles.person, person),
          eq(roles.place, { type: "folder", id: folder }),
        ),
      ),
  );
```

The message carries no rights. Messages get lost, come twice and come late, so Grant only takes it as "something changed" and loads what is true now.

What was said while the connection was gone is not known either. So Grant also loads when the connection is back, unless the provider brings the missed messages along.

For a channel that says other things as well:

```ts
import { simulcast } from "@priemskiyyy/grant-simulcast";
import { realtime } from "src/web/realtime";

export const listen = simulcast(realtime, {
  channel: (who) => `people:${who}`,
  only: ({ event }) => event === "rights",
});
```

## What it is not

It is no protection. A phone in a tunnel hears nothing and keeps its button, and the server says no when somebody presses it.

Who may listen to `rights:ada` is a question for your provider. The channel says when something changed about Ada, and not what.

## License

MIT
