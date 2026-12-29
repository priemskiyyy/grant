# @priemskiyyy/grant-http

Loads what somebody may do from your own server, for [Grant](https://github.com/priemskiyyy/grant) in a browser or on a phone. Again when it may have changed.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-http
```

```ts
// src/web/grant.ts
import { Grant } from "@priemskiyyy/grant";
import { every, http, wake } from "@priemskiyyy/grant-http";
import { resources } from "src/resources";

export const grant = new Grant({
  resources,
  adapter: http({
    url: "/api/rights",
    listen: [wake(), every(60_000)],
  }),
});
```

```ts
import { grant } from "src/web/grant";
import { session } from "src/web/session";

await grant.start({ who: session.user.id });
```

## What your server answers

The same as the adapter of its own Grant loads:

```json
{
  "revision": 42,
  "who": { "id": "ada" },
  "held": [{ "role": "editor", "on": { "type": "folder", "id": "f1" } }]
}
```

```ts
import { Hono } from "hono";
import { loadRights } from "src/server/loadRights";
import { getPerson } from "src/server/session";

export const app = new Hono().get("/api/rights", async (context) => {
  const person = getPerson(context);

  if (person === null) {
    return context.json({ status: "signedOut" }, 401);
  }

  return context.json(await loadRights(person));
});
```

Two things matter here:

- **The person comes from the session.** Never from the address, or everybody can read what everybody else may do.
- **`revision` is higher after every change.** Answers overtake each other, and Grant keeps the one with the highest. A counter on the row of the person will do. [How to count it](https://github.com/priemskiyyy/grant/blob/main/docs/roles.md#the-revision).

Grant reads the answer before it shows anything. Something else than this is a failure, and the rights that were known stay.

## When it loads again

|                        |                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `wake()`               | Somebody comes back to the tab, or the network is back                                                                                 |
| `foreground(AppState)` | Somebody comes back to the app, in React Native                                                                                        |
| `every(60_000)`        | Every minute. This is how long somebody sees a button after losing a role                                                              |
| `simulcast(...)`       | Your server says so, at once, with [`@priemskiyyy/grant-simulcast`](https://github.com/priemskiyyy/grant/tree/main/packages/simulcast) |

Your own is a function that calls `changed` and returns how to stop:

```ts
import type { Listen } from "@priemskiyyy/grant";

/** One stream of Server-Sent Events, without a library. */
export const stream: Listen = ({ changed }) => {
  const events = new EventSource("/api/rights/events");

  // Also when it is connected again: nobody knows what was said in between.
  events.addEventListener("open", changed);
  events.addEventListener("message", changed);

  return () => {
    events.close();
  };
};
```

Let your server write something as soon as somebody connects, such as the comment `: connected`. An iPhone does not see an open connection before the first byte, and misses what changed until then.

When a hundred things change together, it loads once at the beginning and once at the end.

Whatever you choose, a screen is always a little late. That is fine, because the server asks again.

## Options

```ts
import { http } from "@priemskiyyy/grant-http";
import { session } from "src/web/session";

export const adapter = http({
  url: "https://api.example.com/rights",
  // Your server finds out from this who is asking.
  headers: async () => ({
    authorization: `Bearer ${await session.getToken()}`,
  }),
  timeout: 5_000,
  fetch: (url, init) => fetch(url, { ...init, credentials: "include" }),
});
```

`url` may also be a function of the person, so that a cache or a log can tell the addresses apart. Your server must not believe it.

`headers` is asked before every load, because a token gets old. After 10 seconds, or `timeout`, the server counts as gone.

## When it fails

`grant.status` says `failed`, and Grant tries again, slower each time. The error is an `HttpError` when your server answered with something else, and its `status` is `null` when it said nothing in time:

```ts
import { HttpError } from "@priemskiyyy/grant-http";
import { grant } from "src/web/grant";

export const stopWatching = grant.status.subscribe(() => {
  const status = grant.status.get();

  if (
    status.status === "failed" &&
    status.error instanceof HttpError &&
    status.error.status === 401
  ) {
    // The session is over. Show the screen for signing in.
  }
});
```

Works in every browser, in React Native, and in Node 22 and later. It has no dependencies.

## License

MIT
