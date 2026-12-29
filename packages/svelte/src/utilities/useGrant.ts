import type { Grant } from "@priemskiyyy/grant";
import type { Current } from "../types/Current.js";
import type { RegisteredRules } from "../types/RegisteredRules.js";
import { useProvided } from "./internal/useProvided.js";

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
 *   if (grant.current.rights.get().folder.delete(folder).status === "yes") {
 *     await api.remove(folder);
 *   }
 * };
 * ```
 */
// Written out, because the build would put in the rules of an app that registered nothing.
export const useGrant = (): Current<Grant<RegisteredRules>> => {
  const { getGrant } = useProvided("useGrant()");

  return {
    get current() {
      return getGrant();
    },
  };
};
