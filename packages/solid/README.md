# @priemskiyyy/grant-solid

[Grant](https://github.com/priemskiyyy/grant) in Solid: a button that knows whether, and why not.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-solid
```

Say once which rules your app has, next to the Grant:

```ts
// src/web/grant.ts
import { Grant } from "@priemskiyyy/grant";
import { http, wake } from "@priemskiyyy/grant-http";
import { resources } from "src/resources";

export const grant = new Grant({
  resources,
  adapter: http({ url: "/api/rights", listen: [wake()] }),
});

declare module "@priemskiyyy/grant-solid" {
  interface Register {
    grant: typeof grant;
  }
}
```

```tsx
import { GrantProvider } from "@priemskiyyy/grant-solid";
import { Folders } from "src/web/Folders";
import { grant } from "src/web/grant";

export const App = () => (
  <GrantProvider grant={grant}>
    <Folders folders={[]} />
  </GrantProvider>
);
```

The provider only hands it down. Who is there is said with `grant.start({ who })`, after signing in and after signing out.

## `useRights`

```tsx
// src/web/DeleteButton.tsx
import { useRights } from "@priemskiyyy/grant-solid";
import { Show } from "solid-js";
import type { Folder } from "src/types/Folder";

export const DeleteButton = (props: { folder: Folder }) => {
  const decision = useRights((rights) => rights.folder.delete(props.folder));

  return (
    <Show when={decision().status !== "no"}>
      <button disabled={decision().status !== "yes"}>Delete</button>
    </Show>
  );
};
```

It is an accessor. It follows the rights, the props and every signal that your function reads. Answers are compared by what they say: in a list of 200 rows, a new right for one of them draws one row.

An accessor does not tell TypeScript what it was a moment ago. So to say why not, ask for the reason:

```tsx
import { useRights } from "@priemskiyyy/grant-solid";
import { Show } from "solid-js";
import type { Folder } from "src/types/Folder";

export const WhyNot = (props: { folder: Folder }) => {
  const reason = useRights((rights) => {
    const decision = rights.folder.delete(props.folder);

    if (decision.status === "no") {
      return decision.because;
    }

    return null;
  });

  return (
    <Show when={reason() === "never"}>
      <p>It is locked.</p>
    </Show>
  );
};
```

Without a function you get all of it, for a loop:

```tsx
// src/web/Folders.tsx
import { useRights } from "@priemskiyyy/grant-solid";
import { For } from "solid-js";
import type { Folder } from "src/types/Folder";

export const Folders = (props: { folders: Folder[] }) => {
  const rights = useRights();

  return (
    <ul>
      <For each={props.folders}>
        {(one) => (
          <li>
            {one.name}
            <button disabled={rights().folder.rename(one).status !== "yes"}>
              Rename
            </button>
          </li>
        )}
      </For>
    </ul>
  );
};
```

A hidden button protects nothing. The server asks again, every time.

## After an `await`

What a dialog knew when it opened is from before. Ask the Grant itself once more, because a role can be gone by now:

```tsx
import { useGrant } from "@priemskiyyy/grant-solid";
import type { Folder } from "src/types/Folder";
import { send } from "src/web/api";

type Props = { folder: Folder; confirm: () => Promise<void> };

export const DeleteWithDialog = (props: Props) => {
  const grant = useGrant();

  const remove = async () => {
    await props.confirm();

    if (grant().rights.get().folder.delete(props.folder).status === "yes") {
      await send("DELETE", `/folders/${props.folder.id}`);
    }
  };

  return <button onClick={remove}>Delete</button>;
};
```

## Offline

`useGrantStatus()` says how the loading goes. After a failure, the rights that were known stay on the screen, and Grant tries again by itself.

```tsx
import { useGrantStatus } from "@priemskiyyy/grant-solid";
import { Show } from "solid-js";

export const OfflineBanner = () => {
  const status = useGrantStatus();

  return (
    <Show when={status().status === "failed"}>
      <p role="alert">You are offline.</p>
    </Show>
  );
};
```

## The page of a server

A server draws `unknown` for everybody, whatever a Grant in one of its modules says, because that one is shared by all requests. Hand in what you loaded for this person, and the first picture is right:

```tsx
import type { AdapterAnswer } from "@priemskiyyy/grant";
import { GrantProvider } from "@priemskiyyy/grant-solid";
import type { resources } from "src/resources";
import { Folders } from "src/web/Folders";
import { grant } from "src/web/grant";

/** What `/api/rights` answers for this person, too. */
type Props = { loaded: AdapterAnswer<typeof resources> };

export const Page = (props: Props) => (
  <GrantProvider grant={grant} loaded={props.loaded}>
    <Folders folders={[]} />
  </GrantProvider>
);
```

In the browser, start with the same, so that no button blinks while the rights are loaded again: `grant.start({ who, loaded })`. The same in SolidStart.

## See it as somebody else

A provider inside another one shows its part of the screen with other rights. It changes what is drawn, and nothing else:

```tsx
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { GrantProvider } from "@priemskiyyy/grant-solid";
import { resources } from "src/resources";
import { Folders } from "src/web/Folders";

const { grant: preview, become } = createTestGrant(resources);

await become({ role: "viewer", on: "everywhere" });

export const AsViewer = () => (
  <GrantProvider grant={preview}>
    <Folders folders={[]} />
  </GrantProvider>
);
```

For the whole app there is a button in the [devtools](https://github.com/priemskiyyy/grant/tree/main/packages/devtools).

## In a test

```tsx
// src/web/DeleteButton.test.tsx
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { GrantProvider } from "@priemskiyyy/grant-solid";
import { render } from "@solidjs/testing-library";
import { resources } from "src/resources";
import type { Folder } from "src/types/Folder";
import { DeleteButton } from "src/web/DeleteButton";
import { expect, test } from "vitest";

const folder: Folder = {
  id: "f1",
  name: "Answers",
  team: "support",
  owner: "ada",
  isLocked: false,
};

test("the button is gone when the role is gone", async () => {
  // `who` is there for the rules with `me`.
  const { grant, become } = createTestGrant(resources, { who: { id: "ada" } });

  await become({ role: "editor", on: "everywhere" });

  const { queryByRole } = render(() => (
    <GrantProvider grant={grant}>
      <DeleteButton folder={folder} />
    </GrantProvider>
  ));

  expect(queryByRole("button")).not.toBeNull();

  await become();
  expect(queryByRole("button")).toBeNull();
});
```

`forget` is the first second of an app, and `fail` is the train without a network. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with Solid 1.8 and later.

## License

MIT
