<script lang="ts">
  const { run }: { run: () => void } = $props();

  // svelte-ignore state_referenced_locally
  run();
</script>
