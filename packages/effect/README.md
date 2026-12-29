# @priemskiyyy/grant-effect

[Grant](https://github.com/priemskiyyy/grant) in [Effect](https://effect.website): every reason why somebody may not is an error with a tag, and TypeScript knows which ones an action has.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-effect effect
```

```ts
// src/server/rights.ts
import { effect } from "@priemskiyyy/grant-effect";
import { Effect } from "effect";
import { grant } from "src/server/grant";
import { CurrentUser } from "src/services/CurrentUser";

export const { needs, Rights, provide } = effect(grant, {
  who: Effect.map(CurrentUser, ({ id }) => id),
});
```

```ts
// src/server/removeFolder.ts
import { Effect } from "effect";
import { needs } from "src/server/rights";
import { deleteFolder, findFolder } from "src/services/folders";

export const removeFolder = Effect.fn("removeFolder")(function* (id: string) {
  const folder = yield* needs.folder.delete(yield* findFolder(id));

  yield* deleteFolder(folder);
});
```

`who` is an effect, so take the person from the session there. `null` is a guest. What it needs and how it can fail is in the type of `provide`.

## `provide` goes around one request

```ts
import { removeFolder } from "src/server/removeFolder";
import { provide } from "src/server/rights";

export const request = provide(removeFolder("f1"));
```

It loads the rights of whoever asks, once, however many checks there are inside. TypeScript does not let a request run without it.

There is no layer, and please make none. Effect builds a layer once for everybody, and then all of them have the rights of the first one.

With `HttpApi`, put it around what the handler does:

```ts
import { HttpApiBuilder } from "effect/http-api";
import { Api } from "src/server/api";
import { editTicket } from "src/server/editTicket";
import { removeFolder } from "src/server/removeFolder";
import { provide } from "src/server/rights";

export const Handlers = HttpApiBuilder.group(Api, "desk", (handlers) =>
  handlers.handleAll({
    remove: ({ params }) => provide(removeFolder(params.id)),
    edit: ({ params, payload }) => provide(editTicket(params.id, payload)),
  }),
);
```

Not in a middleware. That one runs before the body is there, and whoever sends the body decides how long that takes. They would keep a role that somebody took away meanwhile.

## The errors

| Error               | Status | When                                                                               |
| ------------------- | ------ | ---------------------------------------------------------------------------------- |
| `Hidden`            | 404    | It is not there, or this person may not read it. Nobody can tell which             |
| `NoRole`            | 403    | No role of this person does this here                                              |
| `NotThisRow`        | 403    | A role does this, and not with this object                                         |
| `Never`             | 403    | Forbidden for everybody. `rule` is one of the names that you gave                  |
| `FieldLocked`       | 403    | They may do it, and not change these `fields`                                      |
| `RightsUnavailable` | 503    | From `provide`. The rights could not be loaded. That is no "no". `cause` says why  |
| a defect            | 500    | The object came without a field that a rule looks at. That is a bug on your server |

An action has only the errors that it can have: `Never` is there when a `never` is about it, and `FieldLocked` when you hand in `changes`.

`refusals` is all of them for an endpoint, and each one knows its status:

```ts
import { refusals } from "@priemskiyyy/grant-effect";
import { Schema } from "effect";
import { HttpApiEndpoint } from "effect/http-api";

export const remove = HttpApiEndpoint.delete("remove", "/folders/:id", {
  params: { id: Schema.String },
  error: refusals,
});
```

Give `needs` what your query found, also when that is `null`. With an own error for "not found", everybody learns which folders there are. A cache may keep a 404, so send `cache-control: no-store` as you do for everything that depends on the person.

## A change

```ts
// src/server/editTicket.ts
import { Effect } from "effect";
import { needs } from "src/server/rights";
import { findTicket } from "src/services/folders";

export const editTicket = Effect.fn("editTicket")(function* (
  id: string,
  changes: { team?: string; note?: string },
) {
  const ticket = yield* needs.ticket.edit(yield* findTicket(id), { changes });

  return { ...ticket, ...changes };
});
```

The ticket has to be allowed as it is and as it will be, or somebody moves it into a team where they have no rights. Every field that changes has to be open to this person.

## A list

```ts
import { drizzle } from "@priemskiyyy/grant-drizzle";
import { Effect } from "effect";
import { db } from "src/server/db";
import { Rights } from "src/server/rights";
import { folders } from "src/server/tables";

export const listFolders = Effect.gen(function* () {
  const { folder } = yield* Rights;

  const rows = yield* Effect.promise(() =>
    db.select().from(folders).where(drizzle(folder.read, folders)),
  );

  // The rows are right. `pick` leaves out the fields that are not.
  return rows.map((row) => folder.pick(row));
});
```

## In a test

Nobody has to load anything. `with` makes the rights of somebody from what you say:

```ts
import { Effect } from "effect";
import { grant } from "src/server/grant";
import { removeFolder } from "src/server/removeFolder";
import { Rights } from "src/server/rights";

const rights = grant.with({
  who: { id: "ada" },
  held: [{ role: "admin", on: "everywhere" }],
});

export const asAdmin = removeFolder("f1").pipe(
  Effect.provideService(Rights, rights),
);
```

`attack` from `@priemskiyyy/grant/testing` sends everybody to every route and compares what happened with your rules. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with Effect 4.

## License

MIT
