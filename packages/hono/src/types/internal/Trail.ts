import type { Check } from "src/types/internal/Check";

/** What stands in front of a route so far. */
export type Trail = {
  /** The names that are taken by a check. */
  names: Set<string>;
  checks: Check[];
};
