import type { Grant } from "@priemskiyyy/grant";
import { useProvided } from "src/composables/internal/useProvided";
import type { RegisteredRules } from "src/types/RegisteredRules";
import { computed } from "vue";
import type { ComputedRef } from "vue";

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
 *   if (grant.value.rights.get().folder.delete(folder).status === "yes") {
 *     await api.remove(folder);
 *   }
 * };
 * ```
 */
// Written out, because the build would put in the rules of an app that registered nothing.
export const useGrant = (): ComputedRef<Grant<RegisteredRules>> =>
  computed(useProvided("useGrant()").getGrant);
