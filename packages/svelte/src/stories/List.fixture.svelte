<script lang="ts">
  import GrantProvider from "../context/GrantProvider.svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import Row from "./Row.fixture.svelte";

  const { grant, ids }: GrantProviderProps & { ids: string[] } = $props();
</script>

<GrantProvider {grant}>
  {#each ids as id (id)}
    <Row {id} />
  {/each}
</GrantProvider>
