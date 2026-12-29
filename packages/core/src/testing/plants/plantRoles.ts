import { describeTerm } from "src/rules/describeTerm";
import { changeConditions } from "src/testing/plants/changeConditions";
import { replaceAt } from "src/testing/plants/replaceAt";
import { setEntry } from "src/testing/plants/setEntry";
import type { Conditions } from "src/types/Conditions";
import type { Plan } from "src/types/Plan";
import type { Planted } from "src/types/Planted";
import { unique } from "src/utils/unique";

const dropWays = (rule: Conditions[]): Planted<Conditions[]>[] => {
  // Without its only condition, or its only way, it is "always" or "not at all", and both are there already.
  if (rule.length === 1) {
    return [];
  }

  return rule.map((conditions, at) => ({
    name: `without the way "${conditions.map(({ field, term }) => describeTerm(field, term)).join(" and ")}"`,
    value: replaceAt(rule, at, []),
  }));
};

const changeRule = (
  rule: Conditions[] | undefined,
): Planted<Conditions[] | null>[] => {
  if (rule === undefined) {
    return [{ name: "always", value: [[]] }];
  }

  return [
    { name: "not at all", value: null },
    ...dropWays(rule),
    ...rule.flatMap((conditions, at) =>
      changeConditions(conditions).map(({ name, value }) => ({
        name,
        value: replaceAt(rule, at, [value]),
      })),
    ),
  ];
};

/** "everything" also opens every field, so a role that loses one action has to keep them. */
const keepLocks = ({ roles, locks }: Plan, role: string): Plan["locks"] => {
  if (roles.get(role)?.isEverything !== true) {
    return locks;
  }

  const open = (side: string[] | null) => {
    if (side === null) {
      return null;
    }

    return unique([...side, role]);
  };

  return new Map(
    [...locks].map(([field, { read, write }]) => [
      field,
      { read: open(read), write: open(write) },
    ]),
  );
};

/** Every role once with an action too many, once with one too few, and once with a rule that is a little wrong. */
export const plantRoles = (plan: Plan): Planted<Plan>[] =>
  [...plan.roles].flatMap(([role, { rules }]) =>
    plan.can.flatMap((action) =>
      changeRule(rules.get(action)).map(({ name, value }) => ({
        name: `${plan.type}.${action} by ${role}: ${name}`,
        value: {
          ...plan,
          locks: keepLocks(plan, role),
          roles: setEntry(plan.roles, role, {
            isEverything: false,
            rules: setEntry(rules, action, value),
          }),
        },
      })),
    ),
  );
