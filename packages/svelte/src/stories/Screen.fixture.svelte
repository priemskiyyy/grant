<script lang="ts">
  import GrantProvider from "../context/GrantProvider.svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import Page from "./Page.fixture.svelte";

  const { grant, loaded }: GrantProviderProps = $props();
</script>

<GrantProvider {grant} {loaded}>
  <Page />
</GrantProvider>
