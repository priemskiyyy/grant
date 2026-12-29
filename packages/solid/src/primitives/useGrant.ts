import type { Grant } from "@priemskiyyy/grant";
import type { Accessor } from "solid-js";
import { useProvided } from "src/primitives/internal/useProvided";
import type { RegisteredRules } from "src/types/RegisteredRules";

/**
 * The Grant of this part of the app. After an `await`, ask it again: a role can be gone while a dialog was open.
 *
 * @example
 * ```ts
 * const grant = useGrant();
 *
 * const remove = async () => {
 *   await confirm();
 *
 *   if (grant().rights.get().folder.delete(folder).status === "yes") {
 *     await api.remove(folder);
 *   }
 * };
 * ```
 */
// Written out, because the build would put in the rules of an app that registered nothing.
export const useGrant = (): Accessor<Grant<RegisteredRules>> =>
  useProvided("useGrant()").getGrant;
