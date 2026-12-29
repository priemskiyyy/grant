# @priemskiyyy/grant-react

[Grant](https://github.com/priemskiyyy/grant) in React: a button that knows whether, and why not. On the web and in React Native.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-react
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

declare module "@priemskiyyy/grant-react" {
  interface Register {
    grant: typeof grant;
  }
}
```

```tsx
import { GrantProvider } from "@priemskiyyy/grant-react";
import { grant } from "src/web/grant";
import { Screen } from "src/web/Screen";

export const App = () => (
  <GrantProvider grant={grant}>
    <Screen />
  </GrantProvider>
);
```

The provider only hands it down. Who is there is said with `grant.start({ who })`, after signing in and after signing out.

## `useRights`

```tsx
import { useRights } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Folder } from "src/types/Folder";
import { match } from "ts-pattern";

type Props = { folder: Folder; onDelete: () => Promise<void> };

export const DeleteButton = ({ folder, onDelete }: Props) => {
  const decision = useRights((rights) => rights.folder.delete(folder));

  return match(decision)
    .with({ status: "yes" }, () => <Button onPress={onDelete}>Delete</Button>)
    .with({ status: "unknown" }, () => <Button isLoading>Delete</Button>)
    .with({ status: "no" }, () => null)
    .exhaustive();
};
```

The component draws itself again when this answer changes, and not when another one does. Answers are compared by what they say: in a list of 200 rows, a new right for one of them draws one row.

Without a function you get all of it, for a loop:

```tsx
import { useRights } from "@priemskiyyy/grant-react";
import type { Folder } from "src/types/Folder";

export const Folders = ({ folders }: { folders: Folder[] }) => {
  const { folder } = useRights();

  return (
    <ul>
      {folders.map((one) => (
        <li key={one.id}>
          {one.name}
          <button disabled={folder.rename(one).status !== "yes"}>Rename</button>
        </li>
      ))}
    </ul>
  );
};
```

`Can` is the same in the middle of a screen, where a hook would need a component of its own:

```tsx
import { Can } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Folder } from "src/types/Folder";

export const Toolbar = ({ folder }: { folder: Folder }) => (
  <Can right={(rights) => rights.folder.rename(folder)}>
    {({ status }) => <Button isDisabled={status !== "yes"}>Rename</Button>}
  </Can>
);
```

A hidden button protects nothing. The server asks again, every time.

## After an `await`

What a hook gave you before is from before. A role can be gone while a dialog was open, so ask the Grant itself:

```tsx
import { useGrant } from "@priemskiyyy/grant-react";
import { Button } from "src/Button";
import type { Folder } from "src/types/Folder";
import { send } from "src/web/api";

type Props = { folder: Folder; confirm: () => Promise<void> };

export const DeleteWithDialog = ({ folder, confirm }: Props) => {
  const grant = useGrant();

  const remove = async () => {
    await confirm();

    if (grant.rights.get().folder.delete(folder).status === "yes") {
      await send("DELETE", `/folders/${folder.id}`);
    }
  };

  return <Button onPress={remove}>Delete</Button>;
};
```

## Offline

`useGrantStatus()` says how the loading goes. After a failure, the rights that were known stay on the screen, and Grant tries again by itself.

```tsx
import { useGrantStatus } from "@priemskiyyy/grant-react";

export const OfflineBanner = () => {
  const { status } = useGrantStatus();

  if (status !== "failed") {
    return null;
  }

  return <p role="alert">You are offline.</p>;
};
```

## The page of a server

A server draws `unknown` for everybody, whatever a Grant in one of its modules says, because that one is shared by all requests. Hand in what you loaded for this person, and the first picture is right:

```tsx
import type { AdapterAnswer } from "@priemskiyyy/grant";
import { GrantProvider } from "@priemskiyyy/grant-react";
import type { resources } from "src/resources";
import { grant } from "src/web/grant";
import { Screen } from "src/web/Screen";

/** What `/api/rights` answers for this person, too. */
type Props = { loaded: AdapterAnswer<typeof resources> };

export const Page = ({ loaded }: Props) => (
  <GrantProvider grant={grant} loaded={loaded}>
    <Screen />
  </GrantProvider>
);

/** In the browser, start with the same, so that no button blinks while the rights are loaded again. */
export const startWith = (who: string, { loaded }: Props) =>
  grant.start({ who, loaded });
```

## See it as somebody else

A provider inside another one shows its part of the screen with other rights. It changes what is drawn, and nothing else:

```tsx
import { GrantProvider } from "@priemskiyyy/grant-react";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { resources } from "src/resources";
import { Screen } from "src/web/Screen";

const { grant: preview, become } = createTestGrant(resources);

await become({ role: "viewer", on: "everywhere" });

export const AsViewer = () => (
  <GrantProvider grant={preview}>
    <Screen />
  </GrantProvider>
);
```

For the whole app there is a button in the [devtools](https://github.com/priemskiyyy/grant/tree/main/packages/devtools).

## In a test

```tsx
// src/web/Screen.test.tsx
// @vitest-environment jsdom
import { GrantProvider } from "@priemskiyyy/grant-react";
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { act, render, screen } from "@testing-library/react";
import { resources } from "src/resources";
import { Screen } from "src/web/Screen";
import { expect, test } from "vitest";

test("the button goes dark when the role is gone", async () => {
  // `who` is there for the rules with `me`.
  const { grant, become } = createTestGrant(resources, { who: { id: "ada" } });

  render(
    <GrantProvider grant={grant}>
      <Screen />
    </GrantProvider>,
  );

  const button = screen.getByRole("button", { name: "Rename" });

  await act(() => become({ role: "editor", on: "everywhere" }));
  expect(button).toHaveProperty("disabled", false);

  await act(() => become());
  expect(button).toHaveProperty("disabled", true);
});
```

`forget` is the first second of an app, and `fail` is the train without a network. Without `globals: true` in your Vitest, call `afterEach(cleanup)` of Testing Library yourself. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with React 19.2 and later.

## License

MIT
