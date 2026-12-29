import type { Verdict } from "src/types/Verdict";
import { isNumber } from "src/utils/isNumber";

/** Null is neither small nor large. A number that came as text is not guessed. */
export const compareNumber = (
  found: unknown,
  op: "lte" | "gte",
  limit: number,
): Verdict => {
  if (found === null) {
    return "no";
  }

  if (!isNumber(found)) {
    return "unclear";
  }

  if (op === "lte" ? found <= limit : found >= limit) {
    return "yes";
  }

  return "no";
};
