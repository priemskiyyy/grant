# @priemskiyyy/grant-svelte

[Grant](https://github.com/priemskiyyy/grant) in Svelte 5: a button that knows whether, and why not.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-svelte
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

declare module "@priemskiyyy/grant-svelte" {
  interface Register {
    grant: typeof grant;
  }
}
```

```svelte
<!-- src/web/App.svelte -->
<script lang="ts">
  import { GrantProvider } from "@priemskiyyy/grant-svelte";
  import { grant } from "src/web/grant";
  import Folders from "src/web/Folders.svelte";
</script>

<GrantProvider {grant}>
  <Folders folders={[]} />
</GrantProvider>
```

The provider only hands it down. Who is there is said with `grant.start({ who })`, after signing in and after signing out.

## `useRights`

```svelte
<!-- src/web/DeleteButton.svelte -->
<script lang="ts">
  import { useRights } from "@priemskiyyy/grant-svelte";
  import type { Folder } from "src/types/Folder";

  const { folder }: { folder: Folder } = $props();
  const decision = useRights((rights) => rights.folder.delete(folder));
</script>

{#if decision.current.status === "yes"}
  <button>Delete</button>
{:else if decision.current.status === "unknown"}
  <button disabled>Delete</button>
{:else if decision.current.because === "never"}
  <p>It is locked.</p>
{/if}
```

Read `current` where you need it, and Svelte follows the rights, the props and every state that your function reads. Taken apart, as in `const { current } = useRights()`, it is only what it was.

Nobody can tell whether a server drew the first page, so it starts with `unknown`, and the answer is there before anybody sees it. Read `current` in the markup, in an `onMount` or in a click, and not in the script itself.

The answer is the same object while it says the same. In a long list, put a `$derived` around it: `const answer = $derived(decision.current)`. Then a new right for one of 200 rows draws one row.

Without a function you get all of it, for a loop:

```svelte
<!-- src/web/Folders.svelte -->
<script lang="ts">
  import { useRights } from "@priemskiyyy/grant-svelte";
  import type { Folder } from "src/types/Folder";

  const { folders }: { folders: Folder[] } = $props();
  const rights = useRights();
</script>

<ul>
  {#each folders as folder (folder.id)}
    <li>
      {folder.name}
      <button disabled={rights.current.folder.rename(folder).status !== "yes"}>
        Rename
      </button>
    </li>
  {/each}
</ul>
```

A hidden button protects nothing. The server asks again, every time.

## After an `await`

What a dialog knew when it opened is from before. Ask the Grant itself once more, because a role can be gone by now:

```svelte
<script lang="ts">
  import { useGrant } from "@priemskiyyy/grant-svelte";
  import type { Folder } from "src/types/Folder";
  import { send } from "src/web/api";

  type Props = { folder: Folder; confirm: () => Promise<void> };

  const { folder, confirm }: Props = $props();
  const grant = useGrant();

  const remove = async () => {
    await confirm();

    if (grant.current.rights.get().folder.delete(folder).status === "yes") {
      await send("DELETE", `/folders/${folder.id}`);
    }
  };
</script>

<button onclick={remove}>Delete</button>
```

## Offline

`useGrantStatus()` says how the loading goes. After a failure, the rights that were known stay on the screen, and Grant tries again by itself.

```svelte
<script lang="ts">
  import { useGrantStatus } from "@priemskiyyy/grant-svelte";

  const status = useGrantStatus();
</script>

{#if status.current.status === "failed"}
  <p role="alert">You are offline.</p>
{/if}
```

## The page of a server

A server draws `unknown` for everybody, whatever a Grant in one of its modules says, because that one is shared by all requests. Hand in what you loaded for this person, and the first picture is right:

```svelte
<script lang="ts">
  import type { AdapterAnswer } from "@priemskiyyy/grant";
  import { GrantProvider } from "@priemskiyyy/grant-svelte";
  import type { resources } from "src/resources";
  import Folders from "src/web/Folders.svelte";
  import { grant } from "src/web/grant";

  /** What `/api/rights` answers for this person, too. */
  type Props = { loaded: AdapterAnswer<typeof resources> };

  const { loaded }: Props = $props();
</script>

<GrantProvider {grant} {loaded}>
  <Folders folders={[]} />
</GrantProvider>
```

In the browser, start with the same, so that no button blinks while the rights are loaded again: `grant.start({ who, loaded })`. The same in SvelteKit, where `loaded` comes from `load` in `+layout.server.ts`.

With `experimental.async`, a page wakes up when everything that it awaits is there. Until then a click hears what the server drew.

## See it as somebody else

A provider inside another one shows its part of the screen with other rights. It changes what is drawn, and nothing else:

```svelte
<script lang="ts">
  import { createTestGrant } from "@priemskiyyy/grant/mock";
  import { GrantProvider } from "@priemskiyyy/grant-svelte";
  import { onMount } from "svelte";
  import { resources } from "src/resources";
  import Folders from "src/web/Folders.svelte";

  const { grant: preview, become } = createTestGrant(resources);

  onMount(() => {
    become({ role: "viewer", on: "everywhere" });
  });
</script>

<GrantProvider grant={preview}>
  <Folders folders={[]} />
</GrantProvider>
```

For the whole app there is a button in the [devtools](https://github.com/priemskiyyy/grant/tree/main/packages/devtools).

## In a test

```svelte
<!-- src/web/DeleteButtonFor.svelte -->
<script lang="ts">
  import { GrantProvider } from "@priemskiyyy/grant-svelte";
  import type { GrantProviderProps } from "@priemskiyyy/grant-svelte";
  import type { Folder } from "src/types/Folder";
  import DeleteButton from "src/web/DeleteButton.svelte";

  const { grant, folder }: GrantProviderProps & { folder: Folder } = $props();
</script>

<GrantProvider {grant}>
  <DeleteButton {folder} />
</GrantProvider>
```

```ts
// src/web/DeleteButton.test.ts
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { render } from "@testing-library/svelte";
import { resources } from "src/resources";
import type { Folder } from "src/types/Folder";
import DeleteButtonFor from "src/web/DeleteButtonFor.svelte";
import { flushSync } from "svelte";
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

  const { queryByRole } = render(DeleteButtonFor, { props: { grant, folder } });

  expect(queryByRole("button")).not.toBeNull();

  await become();
  flushSync();
  expect(queryByRole("button")).toBeNull();
});
```

`forget` is the first second of an app, and `fail` is the train without a network. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with Svelte 5.7 and later.

## License

MIT
