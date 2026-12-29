import type { Verdict } from "src/types/Verdict";

/** One comparison of a rule with one object, such as `state is "open"`. It has no content of the object. */
export type Check = {
  field: string;
  /** The rule in words. */
  rule: string;
  /** What came out for this object. */
  holds: Verdict;
};
