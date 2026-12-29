import type { Grant } from "@priemskiyyy/grant";
import type { Moment } from "src/types/internal/Moment";
import type { RegisteredRules } from "src/types/RegisteredRules";
import { shallowRef, watchEffect } from "vue";

/** Follows a Grant, as long as this component is there. */
export const follow = (getGrant: () => Grant<RegisteredRules>) => {
  const look = ({ rights, status }: Grant<RegisteredRules>): Moment => ({
    rights: rights.get(),
    status: status.get(),
  });

  const now = shallowRef(look(getGrant()));

  // At once and not with the next picture, so that nobody asks in between and hears the old answer.
  watchEffect(
    (onCleanup) => {
      const grant = getGrant();

      const tell = () => {
        now.value = look(grant);
      };

      onCleanup(grant.rights.subscribe(tell));
      onCleanup(grant.status.subscribe(tell));
      tell();
    },
    { flush: "sync" },
  );

  return () => now.value;
};
