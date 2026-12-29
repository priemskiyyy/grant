import { createResourceRights } from "src/rights/createResourceRights";
import type { Answer } from "src/types/Answer";
import type { Kept } from "src/types/Kept";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import type { Resources } from "src/types/Resources";
import type { Rights } from "src/types/Rights";

type Options = {
  plans: Plan[];
  /** `null` while nobody knows anything, and then every answer is `unknown`. */
  person: Person | null;
  now: () => number;
  /** Hears of every answer. */
  tell: (answer: Answer) => void;
};

/** What everybody has, also a guest. */
const ANYONE: Kept = { role: "anyone", on: "everywhere" };

/** Makes what one person may do. The rules were read before, and `Rules` is their type. */
export function createRights<Rules extends Resources>(
  options: Options,
): Rights<Rules>;

export function createRights({
  plans,
  person: known,
  now,
  tell,
}: Options): object {
  const person =
    known === null ? null : { ...known, held: [...known.held, ANYONE] };

  return Object.fromEntries(
    plans.map((plan) => [
      plan.type,
      createResourceRights({ plan, plans, person, now, tell }),
    ]),
  );
}
