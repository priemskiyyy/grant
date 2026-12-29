import type { Accessor } from "solid-js";
import { useAwake } from "src/primitives/internal/useAwake";
import { useProvided } from "src/primitives/internal/useProvided";
import type { Moment } from "src/types/internal/Moment";

/** What this part of the page may show: what is true now, or what the server drew while it wakes up. */
export const useNow = (reader: string): Accessor<Moment> => {
  const { first, now } = useProvided(reader);
  const isAwake = useAwake();

  return () => {
    if (isAwake()) {
      return now();
    }

    return first;
  };
};
