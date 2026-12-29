import type { Status } from "@priemskiyyy/grant";
import { createMemo } from "solid-js";
import type { Accessor } from "solid-js";
import { useNow } from "src/primitives/internal/useNow";

/**
 * How the loading goes, for a line such as "You are offline". Whether somebody may do something is in the rights.
 *
 * @example
 * ```ts
 * const status = useGrantStatus();
 * const isOffline = () => status().status === "failed";
 * ```
 */
export const useGrantStatus = (): Accessor<Status> => {
  const now = useNow("useGrantStatus()");

  return createMemo(() => now().status);
};
