<!--
@component
Hands one Grant to the components below. Who is there is said somewhere else, with `grant.start`.

A provider inside another one shows its part of the screen as somebody else sees it.

@example
```svelte
<GrantProvider {grant}>
  <App />
</GrantProvider>
```
-->
<script lang="ts">
  import { onMount, untrack } from "svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import { createFirst } from "./createFirst.js";
  import { findProvided } from "./findProvided.js";
  import { provide } from "./provide.js";

  // As little of TypeScript as there can be, because this file is compiled by the Svelte of the app, and older ones do not read all of it.
  const { grant, loaded, children }: GrantProviderProps = $props();

  // Inside a page that is awake, a new part of it has nothing to wait for.
  const around = findProvided();

  let isAwake = $state(around?.isAwake() ?? false);

  // Never on a server. There a Grant belongs to everybody at once.
  onMount(() => {
    isAwake = true;
  });

  provide({
    getGrant: () => grant,
    isAwake: () => isAwake,
    // Fixed, because all of the page was drawn with the same rights.
    first: untrack(() => createFirst({ grant, loaded })),
  });
</script>

{@render children?.()}
