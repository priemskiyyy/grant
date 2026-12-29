# @priemskiyyy/grant-vue

[Grant](https://github.com/priemskiyyy/grant) in Vue: a button that knows whether, and why not.

```sh
pnpm add @priemskiyyy/grant @priemskiyyy/grant-vue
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

declare module "@priemskiyyy/grant-vue" {
  interface Register {
    grant: typeof grant;
  }
}
```

```vue
<!-- src/web/App.vue -->
<script setup lang="ts">
import { GrantProvider } from "@priemskiyyy/grant-vue";
import { grant } from "src/web/grant";
import Folders from "src/web/Folders.vue";
</script>

<template>
  <GrantProvider :grant="grant">
    <Folders :folders="[]" />
  </GrantProvider>
</template>
```

The provider only hands it down. Who is there is said with `grant.start({ who })`, after signing in and after signing out.

## `useRights`

```vue
<!-- src/web/DeleteButton.vue -->
<script setup lang="ts">
import { useRights } from "@priemskiyyy/grant-vue";
import type { Folder } from "src/types/Folder";

const { folder } = defineProps<{ folder: Folder }>();
const decision = useRights((rights) => rights.folder.delete(folder));
</script>

<template>
  <button v-if="decision.status !== 'no'" :disabled="decision.status !== 'yes'">
    Delete
  </button>
  <p v-else-if="decision.because === 'never'">It is locked.</p>
</template>
```

It is a computed ref. It follows the rights, the props and every ref that your function reads. Answers are compared by what they say: in a list of 200 rows, a new right for one of them draws one row.

Ask for it in the setup of a component, and before the first `await` in there. Anywhere else nobody would ever stop to listen, so that is a `GrantError`.

Without a function you get all of it, for a loop:

```vue
<!-- src/web/Folders.vue -->
<script setup lang="ts">
import { useRights } from "@priemskiyyy/grant-vue";
import type { Folder } from "src/types/Folder";

defineProps<{ folders: Folder[] }>();

const rights = useRights();
</script>

<template>
  <ul>
    <li v-for="folder in folders" :key="folder.id">
      {{ folder.name }}
      <button :disabled="rights.folder.rename(folder).status !== 'yes'">
        Rename
      </button>
    </li>
  </ul>
</template>
```

A hidden button protects nothing. The server asks again, every time.

## After an `await`

What a dialog knew when it opened is from before. Ask the Grant itself once more, because a role can be gone by now:

```vue
<script setup lang="ts">
import { useGrant } from "@priemskiyyy/grant-vue";
import type { Folder } from "src/types/Folder";
import { send } from "src/web/api";

type Props = { folder: Folder; confirm: () => Promise<void> };

const { folder, confirm } = defineProps<Props>();
const grant = useGrant();

const remove = async () => {
  await confirm();

  if (grant.value.rights.get().folder.delete(folder).status === "yes") {
    await send("DELETE", `/folders/${folder.id}`);
  }
};
</script>

<template>
  <button @click="remove">Delete</button>
</template>
```

## Offline

`useGrantStatus()` says how the loading goes. After a failure, the rights that were known stay on the screen, and Grant tries again by itself.

```vue
<script setup lang="ts">
import { useGrantStatus } from "@priemskiyyy/grant-vue";

const status = useGrantStatus();
</script>

<template>
  <p v-if="status.status === 'failed'" role="alert">You are offline.</p>
</template>
```

## The page of a server

A server draws `unknown` for everybody, whatever a Grant in one of its modules says, because that one is shared by all requests. Hand in what you loaded for this person, and the first picture is right:

```vue
<script setup lang="ts">
import type { AdapterAnswer } from "@priemskiyyy/grant";
import { GrantProvider } from "@priemskiyyy/grant-vue";
import type { resources } from "src/resources";
import Folders from "src/web/Folders.vue";
import { grant } from "src/web/grant";

/** What `/api/rights` answers for this person, too. */
defineProps<{ loaded: AdapterAnswer<typeof resources> }>();
</script>

<template>
  <GrantProvider :grant="grant" :loaded="loaded">
    <Folders :folders="[]" />
  </GrantProvider>
</template>
```

In the browser, start with the same, so that no button blinks while the rights are loaded again: `grant.start({ who, loaded })`. The same in Nuxt, where `loaded` comes from `useAsyncData`.

## See it as somebody else

A provider inside another one shows its part of the screen with other rights. It changes what is drawn, and nothing else:

```vue
<script setup lang="ts">
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { GrantProvider } from "@priemskiyyy/grant-vue";
import { resources } from "src/resources";
import Folders from "src/web/Folders.vue";
import { onMounted } from "vue";

const { grant: preview, become } = createTestGrant(resources);

onMounted(() => become({ role: "viewer", on: "everywhere" }));
</script>

<template>
  <GrantProvider :grant="preview">
    <Folders :folders="[]" />
  </GrantProvider>
</template>
```

For the whole app there is a button in the [devtools](https://github.com/priemskiyyy/grant/tree/main/packages/devtools).

## In a test

```ts
// src/web/DeleteButton.test.ts
// @vitest-environment jsdom
import { createTestGrant } from "@priemskiyyy/grant/mock";
import { GrantProvider } from "@priemskiyyy/grant-vue";
import { mount } from "@vue/test-utils";
import { resources } from "src/resources";
import type { Folder } from "src/types/Folder";
import DeleteButton from "src/web/DeleteButton.vue";
import { expect, test } from "vitest";
import { h } from "vue";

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

  const page = mount(() =>
    h(GrantProvider, { grant }, () => h(DeleteButton, { folder })),
  );

  expect(page.find("button").exists()).toBe(true);

  await become();
  await page.vm.$nextTick();
  expect(page.find("button").exists()).toBe(false);
});
```

`forget` is the first second of an app, and `fail` is the train without a network. See the documentation about [testing](https://github.com/priemskiyyy/grant/blob/main/docs/testing.md).

Works with Vue 3.5 and later.

## License

MIT
