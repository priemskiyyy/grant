import { findRule } from "src/rights/findRule";
import { isLive } from "src/rights/isLive";
import { reach } from "src/rights/reach";
import { toTree } from "src/rights/toTree";
import { describeTerm } from "src/rules/describeTerm";
import { decide } from "src/trees/decide";
import type { Check } from "src/types/Check";
import type { Conditions } from "src/types/Conditions";
import type { Held } from "src/types/Held";
import type { Kept } from "src/types/Kept";
import type { NeverStep } from "src/types/NeverStep";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import type { RoleStep } from "src/types/RoleStep";
import type { Verdict } from "src/types/Verdict";
import type { Who } from "src/types/Who";

type Options = {
  plan: Plan;
  plans: Plan[];
  action: string;
  person: Person;
  now: number;
  row: object;
};

const NEVERS: { [Holds in Verdict]: NeverStep["says"] } = {
  yes: "forbids",
  no: "lets it pass",
  unclear: "unclear",
};

/** All of them have to hold. */
const join = (checks: Check[]): Verdict => {
  if (checks.some(({ holds }) => holds === "no")) {
    return "no";
  }

  if (checks.some(({ holds }) => holds === "unclear")) {
    return "unclear";
  }

  return "yes";
};

const check = (
  conditions: Conditions,
  row: object,
  options: { who: Who | null; isNever: boolean },
): Check[] =>
  conditions.map(({ field, term }) => ({
    field,
    rule: describeTerm(field, term),
    holds: decide(toTree([{ field, term }], options), row),
  }));

const getName = (role: Held["role"]) => {
  if (typeof role === "string") {
    return role;
  }

  return role.name;
};

const isKnown = (plans: Plan[], role: Held["role"]) =>
  typeof role !== "string" || plans.some(({ roles }) => roles.has(role));

/** Everybody is `anyone`, and rules that do not speak of that say nothing about it. */
const isSilent = ({ roles }: Plan, { role }: Kept) =>
  role === "anyone" && !roles.has("anyone");

const explainRole = (options: Options, held: Kept): RoleStep => {
  const { plan, plans, action, person, now, row } = options;
  const { role, on, until } = held;
  const rule = findRule(plan, role, action);

  const step = (says: RoleStep["says"], ways: Check[][] = []) => ({
    role: getName(role),
    on,
    ...(until !== undefined && { until }),
    says,
    ways,
  });

  if (!isLive(held, now)) {
    return step("ended");
  }

  if (rule === null && isKnown(plans, role)) {
    return step("not this action");
  }

  if (rule === null) {
    return step("not known");
  }

  const here = decide(reach(plan, on, action), row);

  if (here === "no") {
    return step("another place");
  }

  const ways = rule.map((conditions) =>
    check(conditions, row, { who: person.who, isNever: false }),
  );

  const verdicts = ways.map(join);

  if (here === "yes" && verdicts.includes("yes")) {
    return step("yes", ways);
  }

  if (verdicts.every((verdict) => verdict === "no")) {
    return step("not this row", ways);
  }

  return step("unclear", ways);
};

/** Every role of a person and every rule of an action, and what each of them says about one object. */
export const explain = (
  options: Options,
): { roles: RoleStep[]; nevers: NeverStep[] } => {
  const { plan, action, person, row } = options;

  const nevers = [...(plan.nevers.get(action) ?? [])].map(
    ([rule, conditions]): NeverStep => {
      const checks = check(conditions, row, {
        who: person.who,
        isNever: true,
      });

      return { rule, says: NEVERS[join(checks)], checks };
    },
  );

  return {
    roles: person.held.flatMap((held) => {
      if (isSilent(plan, held)) {
        return [];
      }

      return [explainRole(options, held)];
    }),
    nevers,
  };
};
