import { readConditions } from "src/rules/readConditions";
import { refuse } from "src/rules/refuse";
import type { Conditions } from "src/types/Conditions";

/** Reads when a role may do something: `"always"`, conditions, or a list of those. */
export const readRule = (rule: unknown, at: string): Conditions[] => {
  if (rule === "always") {
    return [[]];
  }

  const given: unknown[] = Array.isArray(rule) ? rule : [rule];

  return given.map((where) => {
    const conditions = readConditions(where, at);

    if (conditions.length === 0) {
      return refuse(
        `${at} has no condition, so it would hold for every object. Write "always" when that is meant.`,
      );
    }

    return conditions;
  });
};
