<script lang="ts">
  import GrantProvider from "../context/GrantProvider.svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import Keeper from "./Keeper.fixture.svelte";

  const { grant, run }: GrantProviderProps & { run: () => void } = $props();
</script>

<GrantProvider {grant}>
  <Keeper {run} />
</GrantProvider>
