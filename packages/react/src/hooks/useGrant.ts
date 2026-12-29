import type { Grant } from "@priemskiyyy/grant";
import { useProvided } from "src/hooks/internal/useProvided";
import type { RegisteredRules } from "src/types/RegisteredRules";

/**
 * The Grant of this tree. After an `await`, ask it again: what a hook gave before remembers old rights.
 *
 * @example
 * ```ts
 * const grant = useGrant();
 *
 * const remove = async () => {
 *   await confirm();
 *
 *   if (grant.rights.get().folder.delete(folder).status === "yes") {
 *     await api.remove(folder);
 *   }
 * };
 * ```
 */
// Written out, because the build would put in the rules of an app that registered nothing.
export const useGrant = (): Grant<RegisteredRules> =>
  useProvided("useGrant()").grant;
