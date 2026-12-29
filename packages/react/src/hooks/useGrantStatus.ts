import type { Status } from "@priemskiyyy/grant";
import { useSyncExternalStore } from "react";
import { useProvided } from "src/hooks/internal/useProvided";

/**
 * How the loading goes, for a line such as "You are offline". Whether somebody may do something is in the rights.
 *
 * @example
 * ```ts
 * const isOffline = useGrantStatus().status === "failed";
 * ```
 */
export const useGrantStatus = (): Status => {
  const { grant, first } = useProvided("useGrantStatus()");

  return useSyncExternalStore(
    grant.status.subscribe,
    grant.status.get,
    () => first.status,
  );
};
