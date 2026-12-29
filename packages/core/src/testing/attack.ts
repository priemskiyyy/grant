import type { Grant } from "src/Grant";
import { createPeople } from "src/testing/createPeople";
import { ask as askRules } from "src/testing/internal/ask";
import { findPlan } from "src/testing/internal/findPlan";
import { isEnough } from "src/testing/internal/isEnough";
import { NOTHING_ASKED } from "src/testing/internal/NOTHING_ASKED";
import { getId } from "src/testing/internal/getId";
import type { ActionOf } from "src/types/ActionOf";
import type { AttackOptions } from "src/types/AttackOptions";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";

type AnyAttempt = {
  person: TestPerson;
  action: string;
  row: object;
  next: object | null;
  changes: object | null;
};

/** Everything that somebody tries with one object: as it is, and once for each move. */
const listAttempts = (row: object, action: string, moves: object[]) => [
  { action, row, next: null, changes: null, how: "", fields: [] },
  ...moves.map((move) => ({
    action,
    row,
    next: { ...row, ...move },
    changes: move,
    fields: Object.keys(move),
    how: ` with ${JSON.stringify(move)}`,
  })),
];

/**
 * Sends everybody to your server with every object, and compares what it did with what the rules say. Returns the lines where they differ, and none when all is well.
 *
 * `ask` does it for real, over your route and your database, and says whether it was done. It may be in any state before, so put the object back first.
 *
 * @example
 * ```ts
 * const problems = await attack({
 *   grant,
 *   type: "ticket",
 *   rows,
 *   actions: ["reply", "delete"],
 *   // Into another team: that is two questions, and `changes` is what they send.
 *   moves: { change: [{ team: "t2" }] },
 *   ask: async ({ person, action, row, changes }) =>
 *     (await send({ person, action, row, changes })).status === 200,
 * });
 *
 * expect(problems).toEqual([]); // or ["admin of another team could delete k1"]
 * ```
 */
export function attack<
  Rules extends Resources,
  Type extends keyof Rules & string,
  Action extends ActionOf<Rules[Type]> = ActionOf<Rules[Type]>,
>(
  options: { grant: Grant<Rules>; type: Type } & AttackOptions<
    Rules,
    Type,
    Action
  >,
): Promise<string[]>;

export async function attack({
  grant,
  type,
  rows,
  actions,
  moves = {},
  ask,
  people,
  ...options
}: {
  grant: AnyGrant;
  type: string;
  rows: object[];
  actions?: string[];
  moves?: { [action: string]: object[] | undefined };
  ask: (attempt: AnyAttempt) => boolean | Promise<boolean>;
} & AnyPeopleOption): Promise<string[]> {
  const { can } = findPlan(grant.resources, type);
  const problems: string[] = [];
  let asked = 0;

  for (const row of rows) {
    const everybody = people ?? createPeople({ grant, type, row, ...options });

    const attempts = (actions ?? can).flatMap((action) =>
      listAttempts(row, action, moves[action] ?? []),
    );

    for (const person of everybody) {
      for (const { how, fields, ...attempt } of attempts) {
        const { action, next } = attempt;

        if (isEnough(grant, problems)) {
          return problems;
        }

        // Who moves a ticket also has to be allowed to change the field that says where it is.
        const should = [row, next ?? row].every((one) =>
          askRules(grant, person, {
            name: `${type}.${action}`,
            row: one,
            fields,
          }),
        );

        // One after the other, because they share one server and one object.
        const did = await ask({ person, ...attempt });

        asked += 1;

        if (did !== should) {
          problems.push(
            `${person.name} ${did ? "could" : "could not"} ${action} ${getId(row)}${how}`,
          );
        }
      }
    }
  }

  if (asked === 0) {
    return [NOTHING_ASKED];
  }

  return problems;
}
