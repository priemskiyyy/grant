import type { Status } from "@priemskiyyy/grant";
import { useNow } from "src/composables/internal/useNow";
import { computed } from "vue";
import type { ComputedRef } from "vue";

/**
 * How the loading goes, for a line such as "You are offline". Whether somebody may do something is in the rights.
 *
 * @example
 * ```ts
 * const status = useGrantStatus();
 * const isOffline = computed(() => status.value.status === "failed");
 * ```
 */
export const useGrantStatus = (): ComputedRef<Status> => {
  const getNow = useNow("useGrantStatus()");

  return computed(() => getNow().status);
};
