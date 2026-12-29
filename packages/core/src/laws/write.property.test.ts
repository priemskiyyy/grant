import fc from "fast-check";
import { RUNS } from "src/laws/runs.fixture";
import { rules } from "src/laws/thing.fixture";
import { readResources } from "src/rules/readResources";
import { createLock } from "src/testing/createLock";
import { writeResource } from "src/testing/internal/writeResource";
import { plantLocks } from "src/testing/plants/plantLocks";
import { plantNevers } from "src/testing/plants/plantNevers";
import { plantRoles } from "src/testing/plants/plantRoles";
import { plantWays } from "src/testing/plants/plantWays";
import { expect, test } from "vitest";

test("rules that were read and written back say the same, and every planted one can be read", () => {
  let same = 0;
  let planted = 0;

  fc.assert(
    fc.property(rules, (resources) => {
      const plans = readResources(resources);
      const lock = createLock(resources);

      expect(
        createLock(
          Object.fromEntries(
            plans.map((plan) => [plan.type, writeResource(plan)]),
          ),
        ),
      ).toEqual(lock);

      for (const list of [plantRoles, plantNevers, plantWays, plantLocks]) {
        for (const { value } of plans.flatMap(list)) {
          const other = createLock({
            ...resources,
            [value.type]: writeResource(value),
          });

          planted += 1;
          same += Number(JSON.stringify(other) === JSON.stringify(lock));
        }
      }
    }),
    { numRuns: RUNS / 5 },
  );

  // Some change nothing, such as one of two ways that are the same.
  expect(same / planted).toBeLessThan(0.3);
});
