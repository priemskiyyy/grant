import type { Held } from "src/types/Held";
import type { Plan } from "src/types/Plan";

/**
 * What the code does not know: a role that is nowhere here, or an action of a role that somebody put together. It gives nothing today, and nobody knows what it gives tomorrow.
 */
export const listStrangers = (
  plans: Plan[],
  reached: Plan[],
  role: Held["role"],
): string[] => {
  if (typeof role !== "string") {
    const known = plans.flatMap(({ type, can }) =>
      can.map((action) => `${type}.${action}`),
    );

    return role.can.filter((action) => !known.includes(action));
  }

  if (reached.some(({ roles }) => roles.has(role))) {
    return [];
  }

  return [role];
};
