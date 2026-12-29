import { findRule } from "src/rights/findRule";
import { opensField } from "src/rights/opensField";
import type { Held } from "src/types/Held";
import type { Offer } from "src/types/Offer";
import type { Plan } from "src/types/Plan";

type Role = Held["role"];

const isAlways = (plan: Plan, role: Role, action: string) =>
  findRule(plan, role, action)?.some(({ length }) => length === 0) ?? false;

/** Everything that a role would give on one resource. */
export const listOffers = (plan: Plan, role: Role): Offer[] => {
  const actions = plan.can.flatMap((action): Offer[] => {
    if (findRule(plan, role, action) === null) {
      return [];
    }

    return [
      {
        name: `${plan.type}.${action}`,
        // The same role gives the same, also with a condition. Two conditions of two roles are not compared.
        isCoveredBy: (held) =>
          isAlways(plan, held.role, action) || held.role === role,
      },
    ];
  });

  const fields = [...plan.locks].flatMap(([field, lock]) =>
    (["read", "write"] satisfies ("read" | "write")[]).flatMap(
      (side): Offer[] => {
        if (lock[side] === null || !opensField(plan, role, field, side)) {
          return [];
        }

        return [
          {
            name: `${plan.type}.${field}:${side}`,
            isCoveredBy: (held) => opensField(plan, held.role, field, side),
          },
        ];
      },
    ),
  );

  return [...actions, ...fields];
};
