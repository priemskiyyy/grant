import { useAwake } from "src/composables/internal/useAwake";
import { useProvided } from "src/composables/internal/useProvided";
import type { Moment } from "src/types/internal/Moment";

/** What this component may show: what is true now, or what the server drew while it wakes up. */
export const useNow = (reader: string): (() => Moment) => {
  const { first, getNow } = useProvided(reader);
  const isAwake = useAwake();

  return () => {
    if (isAwake.value) {
      return getNow();
    }

    return first;
  };
};
