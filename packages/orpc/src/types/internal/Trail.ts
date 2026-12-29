import type { Check } from "src/types/internal/Check";

/** What stands in front of a procedure so far. */
export type Trail = {
  /** Which call this is. A procedure can call another one, or itself, with its own context, and that call starts with no checks. */
  run: unknown;
  /** The names in the context that are taken by a check. */
  names: string[];
  checks: Check[];
};
