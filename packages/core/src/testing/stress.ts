import type { Grant } from "src/Grant";
import { createHistory } from "src/testing/internal/createHistory";
import { createRandom } from "src/testing/internal/createRandom";
import { findPlan } from "src/testing/internal/findPlan";
import { getId } from "src/testing/internal/getId";
import { joinPeople } from "src/testing/internal/joinPeople";
import { NOTHING_ASKED } from "src/testing/internal/NOTHING_ASKED";
import { play } from "src/testing/internal/play";
import { shorten } from "src/testing/internal/shorten";
import type { ActionOf } from "src/types/ActionOf";
import type { StressOptions } from "src/types/StressOptions";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { Resources } from "src/types/Resources";
import type { StressStep } from "src/types/StressStep";
import type { TestPerson } from "src/types/TestPerson";

/** A race does not lose every time. */
const TRIES = 3;

const describeStep = (step: StressStep) => {
  if (step.does === "wait") {
    return "everything that runs comes to its end";
  }

  if (step.does === "ask") {
    return `${step.who} asks to ${step.action} ${getId(step.row)}`;
  }

  return `${step.who} becomes ${step.person.name}`;
};

/**
 * Changes the roles of two people while their requests run, and looks for an answer that was never right: one from before a change that is over, or one that belongs to the other person. That is what a cache does when nobody looks.
 *
 * `become` gives a person their roles, on your server and in your database. `ask` does it for real, like in `attack`. Returns nothing when all is well, and otherwise the mistake, its seed, and the shortest history that still fails.
 *
 * @example
 * ```ts
 * const problems = await stress({
 *   grant,
 *   type: "ticket",
 *   rows,
 *   become: ({ who, person }) => database.setRoles(who, person.loaded.held),
 *   ask: async ({ who, action, row }) =>
 *     (await send({ who, action, row })).status === 200,
 * });
 *
 * expect(problems).toEqual([]);
 * // [
 * //   "ada could delete k1 as somebody without a role",
 * //   "seed 7, and the shortest history is:",
 * //   "1. ada becomes admin everywhere",
 * //   ...
 * ```
 */
export function stress<
  Rules extends Resources,
  Type extends keyof Rules & string,
  Action extends ActionOf<Rules[Type]> = ActionOf<Rules[Type]>,
>(
  options: { grant: Grant<Rules>; type: Type } & StressOptions<
    Rules,
    Type,
    Action
  >,
): Promise<string[]>;

export async function stress({
  grant,
  type,
  rows,
  actions,
  become,
  ask,
  runs = 100,
  steps: length = 12,
  seed = 1,
  users = ["ada", "bob"],
  ...options
}: {
  grant: AnyGrant;
  type: string;
  rows: object[];
  actions?: string[];
  become: (change: { who: string; person: TestPerson }) => void | Promise<void>;
  ask: (attempt: {
    who: string;
    action: string;
    row: object;
  }) => boolean | Promise<boolean>;
  runs?: number;
  steps?: number;
  seed?: number;
  users?: string[];
} & AnyPeopleOption): Promise<string[]> {
  const people = joinPeople({ grant, type, rows, ...options }).filter(
    // A guest is nobody, so nobody can become one.
    ({ loaded }) => loaded.who !== null,
  );

  let asked = 0;

  const count: typeof ask = (attempt) => {
    asked += 1;

    return ask(attempt);
  };

  const wanted = actions ?? findPlan(grant.resources, type).can;

  if ([people, wanted, rows, users].some((list) => list.length === 0)) {
    return [NOTHING_ASKED];
  }

  const fails = async (steps: StressStep[]) => {
    for (let turn = 0; turn < TRIES; turn += 1) {
      const problem = await play({
        grant,
        type,
        steps,
        users,
        become,
        ask,
      });

      if (problem !== null) {
        return problem;
      }
    }

    return null;
  };

  for (let run = 0; run < runs; run += 1) {
    const history = createHistory({
      random: createRandom(seed + run),
      length,
      users,
      people,
      actions: wanted,
      rows,
    });

    const problem = await play({
      grant,
      type,
      steps: history,
      users,
      become,
      ask: count,
    });

    if (problem !== null) {
      const shortest = await shorten(history, problem, fails);

      return [
        shortest.problem,
        `seed ${seed + run}, and the shortest history that still fails:`,
        ...shortest.steps.map(
          (step, index) => `${index + 1}. ${describeStep(step)}`,
        ),
      ];
    }
  }

  if (asked === 0) {
    return [NOTHING_ASKED];
  }

  return [];
}
