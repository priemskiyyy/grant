import { compareValue } from "src/trees/compareValue";
import type { Plain } from "src/types/Plain";
import type { Verdict } from "src/types/Verdict";

/** Whether a list has it. No list at all, which is null, has nothing. */
export const compareList = (found: unknown, wanted: Plain): Verdict => {
  if (found === null) {
    return "no";
  }

  if (!Array.isArray(found)) {
    return "unclear";
  }

  // `map` would jump over a hole.
  const verdicts = Array.from(found, (item: unknown) =>
    compareValue(item, wanted),
  );

  if (verdicts.includes("yes")) {
    return "yes";
  }

  if (verdicts.includes("unclear")) {
    return "unclear";
  }

  return "no";
};
