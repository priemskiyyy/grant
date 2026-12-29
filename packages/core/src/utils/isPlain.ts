import type { Plain } from "src/types/Plain";
import { isNumber } from "src/utils/isNumber";

/** `NaN` and infinity are no numbers for a rule: no JSON and no database column keeps them. */
export const isPlain = (value: unknown): value is Plain =>
  value === null ||
  typeof value === "string" ||
  typeof value === "boolean" ||
  isNumber(value);
