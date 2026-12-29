import { Grant } from "src/Grant";
import { compareLocks } from "src/testing/compareLocks";
import { createLock } from "src/testing/createLock";
import { findPlan } from "src/testing/internal/findPlan";
import { isAbout } from "src/testing/internal/isAbout";
import { ORIGINS } from "src/testing/internal/ORIGINS";
import { writeResource } from "src/testing/internal/writeResource";
import { plantLocks } from "src/testing/plants/plantLocks";
import { plantNevers } from "src/testing/plants/plantNevers";
import { plantRoles } from "src/testing/plants/plantRoles";
import { plantWays } from "src/testing/plants/plantWays";
import type { ActionOf } from "src/types/ActionOf";
import type { Resources } from "src/types/Resources";

/** Whatever it says or throws, it noticed something. */
const isNoticed = async (check: () => string[] | Promise<string[]>) => {
  try {
    const problems = await check();

    return problems.length > 0;
  } catch {
    return true;
  }
};

/**
 * Finds out what your tests are worth. It plants one mistake after another into your rules, such as a forgotten condition or an action too many, and runs your check with each. Returns the mistakes that nobody noticed.
 *
 * @example
 * ```ts
 * const missed = await plant({
 *   resources,
 *   type: "ticket",
 *   check: (grant) => matrix({ grant, type: "ticket", row, expect: table }),
 * });
 *
 * expect(missed).toEqual([]); // or ['ticket.reply by agent: without "assignee is me"']
 * ```
 */
export function plant<
  const Rules extends Resources,
  Type extends keyof Rules & string,
>(options: {
  resources: Rules;
  type: Type;
  /** Your test. It gives what is wrong, like `matrix` and `attack`, or it throws. */
  check: (grant: Grant<Rules>) => string[] | Promise<string[]>;
  /** The actions that your check asks about. Without it there are mistakes in all of them, and in the locked fields as well. */
  actions?: ActionOf<Rules[Type]>[];
  /** Mistakes that you have looked at and that change nothing, by their names. */
  except?: string[];
  now?: () => number;
}): Promise<string[]>;

export async function plant({
  resources,
  type,
  check,
  actions,
  except = [],
  now = Date.now,
}: {
  resources: Resources;
  type: string;
  check: (grant: Grant<Resources>) => string[] | Promise<string[]>;
  actions?: string[];
  except?: string[];
  now?: () => number;
}): Promise<string[]> {
  const run = async (rules: Resources) =>
    check(new Grant({ resources: rules, now }));

  const problems = await run(resources);

  // With a red test everything would look noticed.
  if (problems.length > 0) {
    return [
      "your check has to pass before anything can be planted, and it says:",
      ...problems,
    ];
  }

  const plan = findPlan(resources, type);
  const lock = createLock(resources);
  const missed: string[] = [];

  const plants = [plantRoles, plantNevers, plantWays, plantLocks].flatMap(
    (list) => list(plan),
  );

  for (const { name, value } of plants) {
    const rules = { ...resources, [type]: writeResource(value) };

    ORIGINS.set(rules, resources);

    const changes = compareLocks(lock, createLock(rules));

    // A mistake that changes nothing is none.
    if (!changes.some(({ fact }) => isAbout(fact, { type, actions }))) {
      continue;
    }

    if (!(await isNoticed(() => run(rules)))) {
      missed.push(name);
    }
  }

  return [
    ...missed.filter((name) => !except.includes(name)),
    ...except.flatMap((name) => {
      if (missed.includes(name)) {
        return [];
      }

      return [`${name}: this is in \`except\`, and your check notices it`];
    }),
  ];
}
