<script lang="ts">
  import { useRights } from "../utilities/useRights.js";
  import { draw } from "./drawn.fixture.js";
  import { createFolder } from "./office.fixture.js";

  const { id }: { id: string } = $props();
  const decision = useRights(({ folder }) => folder.rename(createFolder(id)));

  // Told only when the answer is another one, although everything asks again.
  const answer = $derived(decision.current);
</script>

<p>{draw(`${id} ${answer.status}`)}</p>
