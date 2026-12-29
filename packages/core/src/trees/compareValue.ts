import { looksSame } from "src/trees/looksSame";
import type { Plain } from "src/types/Plain";
import type { Verdict } from "src/types/Verdict";
import { isPlain } from "src/utils/isPlain";

/** Two nulls are the same, unlike in a database. */
export const compareValue = (found: unknown, wanted: Plain): Verdict => {
  if (found === wanted) {
    return "yes";
  }

  // A `Date` is not compared, and is surely not nothing.
  if (wanted === null && found !== undefined) {
    return "no";
  }

  if (!isPlain(found) || looksSame(found, wanted)) {
    return "unclear";
  }

  return "no";
};
