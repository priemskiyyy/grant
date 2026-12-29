import { createAsk } from "src/rights/createAsk";
import { createLocks } from "src/rights/createLocks";
import { give } from "src/rights/give";
import type { Answer } from "src/types/Answer";
import type { Held } from "src/types/Held";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import { unique } from "src/utils/unique";

type Options = {
  plan: Plan;
  plans: Plan[];
  person: Person | null;
  now: () => number;
  tell: (answer: Answer) => void;
};

const NOBODY: Person = { who: null, held: [] };

/** Makes everything that can be asked about one resource, such as `rights.ticket`. */
export const createResourceRights = (options: Options): object => {
  const { plan, plans, person, now, tell } = options;
  const known = { plan, person: person ?? NOBODY, now };
  const access = createLocks(known);

  const asks = plan.can.map((action): [string, unknown] => [
    action,
    createAsk({
      plan,
      plans,
      action,
      person,
      now,
      access: action === "create" ? createLocks({ ...known, action }) : access,
      tell,
    }),
  ]);

  return Object.fromEntries([
    ...asks,
    [
      "pick",
      (row: object) =>
        Object.fromEntries(
          Object.entries(row).filter(
            ([field]) => access(field, row) !== "hidden",
          ),
        ),
    ],
    [
      "fields",
      (row: object) =>
        Object.fromEntries(
          // A field that the server left out is still hidden.
          unique([...Object.keys(row), ...plan.locks.keys()]).map((field) => [
            field,
            access(field, row),
          ]),
        ),
    ],
    [
      "give",
      (
        role: Held["role"],
        on: object | "everywhere",
        { until }: { until?: unknown } = {},
      ) => give({ plan, plans, person, now: now(), role, on, until }),
    ],
  ]);
};
