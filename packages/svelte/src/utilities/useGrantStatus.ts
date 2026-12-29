import type { Status } from "@priemskiyyy/grant";
import type { Current } from "../types/Current.js";
import { useObservable } from "./internal/useObservable.svelte.js";
import { useProvided } from "./internal/useProvided.js";

/**
 * How the loading goes, for a line such as "You are offline". Whether somebody may do something is in the rights.
 *
 * @example
 * ```ts
 * const status = useGrantStatus();
 * const isOffline = $derived(status.current.status === "failed");
 * ```
 */
export const useGrantStatus = (): Current<Status> => {
  const { getGrant, isAwake, first } = useProvided("useGrantStatus()");

  return useObservable(() => getGrant().status, {
    isAwake,
    first: first.status,
  });
};
