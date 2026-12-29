<script lang="ts">
  import GrantProvider from "../context/GrantProvider.svelte";
  import type { GrantProviderProps } from "../types/GrantProviderProps.js";
  import Row from "./Row.fixture.svelte";

  const { grant, inner }: GrantProviderProps & { inner: typeof grant } =
    $props();
</script>

<GrantProvider {grant}>
  <Row id="f1" />
  <GrantProvider grant={inner}>
    <Row id="f1" />
  </GrantProvider>
</GrantProvider>
