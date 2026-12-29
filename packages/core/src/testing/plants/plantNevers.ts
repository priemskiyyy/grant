import { changeConditions } from "src/testing/plants/changeConditions";
import { setEntry } from "src/testing/plants/setEntry";
import type { Conditions } from "src/types/Conditions";
import type { Plan } from "src/types/Plan";
import type { Planted } from "src/types/Planted";

/** Every rule under `never` once forgotten, and once a little wrong. */
export const plantNevers = (plan: Plan): Planted<Plan>[] =>
  [...plan.nevers].flatMap(([action, rules]) =>
    [...rules].flatMap(([rule, conditions]) => {
      const changes: Planted<Conditions | null>[] = [
        { name: "forgotten", value: null },
        ...changeConditions(conditions),
      ];

      return changes.map(({ name, value }) => ({
        name: `${plan.type}.${action} never ${rule}: ${name}`,
        value: {
          ...plan,
          nevers: setEntry(plan.nevers, action, setEntry(rules, rule, value)),
        },
      }));
    }),
  );
