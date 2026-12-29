<script lang="ts">
  import { GrantProvider } from "@priemskiyyy/grant-svelte";
  import { grant } from "../grant.ts";
  import Row from "./Row.svelte";
</script>

<GrantProvider
  {grant}
  loaded={{
    who: { id: "ada" },
    held: [{ role: "editor", on: "everywhere" }],
  }}
>
  <Row />
</GrantProvider>
