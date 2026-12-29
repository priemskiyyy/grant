import type { Conditions } from "src/types/Conditions";
import type { Held } from "src/types/Held";
import type { Plan } from "src/types/Plan";

/** What a role says about an action, or `null` when it does not have it. A role or an action that the code does not know any more has nothing. */
export const findRule = (
  { type, can, roles }: Plan,
  role: Held["role"],
  action: string,
): Conditions[] | null => {
  if (typeof role === "string") {
    return roles.get(role)?.rules.get(action) ?? null;
  }

  if (can.includes(action) && role.can.includes(`${type}.${action}`)) {
    return [[]];
  }

  return null;
};
