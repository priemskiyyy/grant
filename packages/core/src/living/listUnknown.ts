import type { Held } from "src/types/Held";
import type { Plan } from "src/types/Plan";
import { unique } from "src/utils/unique";

/** What is written down somewhere and no longer in the code. */
export const listUnknown = (plans: Plan[], held: Held[]): string[] => {
  const actions = new Set(
    plans.flatMap(({ type, can }) => can.map((action) => `${type}.${action}`)),
  );

  const places = new Set(
    plans.flatMap(({ type, ways }) => [type, ...ways.keys()]),
  );

  const names = held.flatMap(({ role, on }) => {
    const roles = typeof role === "string" ? [role] : [];
    const can = typeof role === "string" ? [] : role.can;
    const place = on === "everywhere" ? [] : [on.type];

    return [
      ...roles.filter((name) => !plans.some((plan) => plan.roles.has(name))),
      ...can.filter((name) => !actions.has(name)),
      ...place.filter((name) => !places.has(name)),
    ];
  });

  return unique(names);
};
