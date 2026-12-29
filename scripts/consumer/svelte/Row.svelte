<script lang="ts">
  import { useRights } from "@priemskiyyy/grant-svelte";
  import { mine } from "../grant.ts";

  const decision = useRights(({ folder }) => folder.delete(mine));
</script>

<button disabled={decision.current.status !== "yes"}>
  {decision.current.status}
</button>
