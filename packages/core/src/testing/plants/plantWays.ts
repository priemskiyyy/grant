import { replaceAt } from "src/testing/plants/replaceAt";
import { setEntry } from "src/testing/plants/setEntry";
import type { Plan } from "src/types/Plan";
import type { Planted } from "src/types/Planted";

/** Every way to a parent once forgotten. */
export const plantWays = (plan: Plan): Planted<Plan>[] =>
  [...plan.ways].flatMap(([parent, found]) =>
    found.map(({ field }, at) => ({
      name: `${plan.type} inside ${parent}: without "${field}"`,
      value: {
        ...plan,
        ways: setEntry(plan.ways, parent, replaceAt(found, at, [])),
      },
    })),
  );
