<script lang="ts">
  import { useGrantStatus } from "../utilities/useGrantStatus.js";
  import { useRights } from "../utilities/useRights.js";
  import { draw } from "./drawn.fixture.js";
  import { createFolder } from "./office.fixture.js";

  const status = useGrantStatus();
  const rename = useRights(({ folder }) => folder.rename(createFolder("f1")));
</script>

<p>{draw(`${rename.current.status}, ${status.current.status}`)}</p>
