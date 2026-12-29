import { isRef } from "src/rules/isRef";
import type { Conditions } from "src/types/Conditions";
import type { Plan } from "src/types/Plan";
import type { Resource } from "src/types/Resource";
import type { Term } from "src/types/Term";

const writeTerm = ({ word, given }: Term) => {
  if (word === "is") {
    return { in: given };
  }

  if (word === "not" || isRef(given)) {
    return { [word]: given };
  }

  return { [word]: given[0] };
};

const writeConditions = (conditions: Conditions) => {
  const where = new Map<string, object>();

  for (const { field, term } of conditions) {
    where.set(field, { ...where.get(field), ...writeTerm(term) });
  }

  return Object.fromEntries(where);
};

const writeRules = (rules: Map<string, Conditions[]>): object =>
  Object.fromEntries<unknown>(
    [...rules].map(([action, rule]) => {
      // An object without a condition is refused, because it looks like a mistake.
      if (rule.some(({ length }) => length === 0)) {
        return [action, "always"];
      }

      return [action, rule.map(writeConditions)];
    }),
  );

/** Turns rules that were read back into rules that can be given to a Grant. */
export const writeResource = (plan: Plan): Resource => {
  const { can, roles, nevers, ways, locks } = plan;

  return {
    can,
    roles: Object.fromEntries(
      [...roles].map(([role, { isEverything, rules }]): [string, unknown] => {
        if (isEverything) {
          return [role, "everything"];
        }

        return [role, writeRules(rules)];
      }),
    ),
    never: Object.fromEntries(
      [...nevers].map(([action, rules]) => [
        action,
        Object.fromEntries(
          [...rules].map(([rule, conditions]) => [
            rule,
            writeConditions(conditions),
          ]),
        ),
      ]),
    ),
    inside: Object.fromEntries(
      [...ways].map(([parent, found]) => [
        parent,
        found.map(({ field, op, isShared }) => {
          const way = op === "has" ? { has: field } : field;

          if (isShared) {
            return { shared: way };
          }

          return way;
        }),
      ]),
    ),
    only: Object.fromEntries(
      [...locks].map(([field, { read, write }]) => [
        field,
        { ...(read !== null && { read }), ...(write !== null && { write }) },
      ]),
    ),
  };
};
