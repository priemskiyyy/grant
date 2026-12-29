<script lang="ts">
  import GrantProvider from "../context/GrantProvider.svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import Page from "./Page.fixture.svelte";

  const { grant }: GrantProviderProps = $props();
  let isOpen = $state(false);
</script>

<GrantProvider {grant}>
  {#if isOpen}
    <Page />
    <GrantProvider {grant}>
      <Page />
    </GrantProvider>
  {:else}
    <button onclick={() => (isOpen = true)}>Open</button>
  {/if}
</GrantProvider>
