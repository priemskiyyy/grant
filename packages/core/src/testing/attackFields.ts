import type { Grant } from "src/Grant";
import { ask as askRules } from "src/testing/internal/ask";
import { getId } from "src/testing/internal/getId";
import { joinPeople } from "src/testing/internal/joinPeople";
import { listAccess } from "src/testing/internal/listAccess";
import { isEnough } from "src/testing/internal/isEnough";
import { NOTHING_ASKED } from "src/testing/internal/NOTHING_ASKED";
import type { AttackFieldsOptions } from "src/types/AttackFieldsOptions";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";

/**
 * Everybody opens every object, and has to get it with the fields that the rules show, no more and no less. That is the test for a route that forgot `pick`.
 *
 * `ask` gives what came out of the server, or `null` when it said no. A hidden field may not be there at all: also `null` says that there is something.
 *
 * @example
 * ```ts
 * const problems = await attackFields({
 *   grant,
 *   type: "ticket",
 *   action: "read",
 *   rows,
 *   ask: async ({ person, row }) => open(person, row.id),
 * });
 *
 * expect(problems).toEqual([]); // or ["viewer of the team sees `note` of k1"]
 * ```
 */
export function attackFields<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: { grant: Grant<Rules>; type: Type } & AttackFieldsOptions<
    Rules,
    Type
  >,
): Promise<string[]>;

export async function attackFields({
  grant,
  type,
  action,
  rows,
  ask,
  ...options
}: {
  grant: AnyGrant;
  type: string;
  action: string;
  rows: object[];
  ask: (attempt: {
    person: TestPerson;
    row: object;
  }) => object | null | Promise<object | null>;
} & AnyPeopleOption): Promise<string[]> {
  const problems: string[] = [];
  let asked = 0;

  for (const row of rows) {
    for (const person of joinPeople({ grant, type, rows: [row], ...options })) {
      if (isEnough(grant, problems)) {
        return problems;
      }

      const fields = listAccess(grant, person, type, row);

      const isAllowed = askRules(grant, person, {
        name: `${type}.${action}`,
        row,
      });

      const answer = await ask({ person, row });

      asked += 1;

      if (isAllowed !== (answer !== null)) {
        problems.push(
          `${person.name} ${isAllowed ? "does not see" : "sees"} ${getId(row)}`,
        );
      }

      if (!isAllowed || answer === null) {
        continue;
      }

      const seen = Object.keys(answer);

      problems.push(
        ...fields.flatMap(([field, access]) => {
          const isShown = access !== "hidden";

          if (isShown === seen.includes(field)) {
            return [];
          }

          // Your object of the test does not have it, so nobody can miss it.
          if (isShown && !Object.hasOwn(row, field)) {
            return [];
          }

          return [
            `${person.name} ${isShown ? "does not see" : "sees"} \`${field}\` of ${getId(row)}`,
          ];
        }),
      );
    }
  }

  if (asked === 0) {
    return [NOTHING_ASKED];
  }

  return problems;
}
