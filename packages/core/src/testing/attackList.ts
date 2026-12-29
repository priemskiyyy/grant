import type { Grant } from "src/Grant";
import { ask as askRules } from "src/testing/internal/ask";
import { getId } from "src/testing/internal/getId";
import { joinPeople } from "src/testing/internal/joinPeople";
import { isEnough } from "src/testing/internal/isEnough";
import { NOTHING_ASKED } from "src/testing/internal/NOTHING_ASKED";
import type { AttackListOptions } from "src/types/AttackListOptions";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";
import { unique } from "src/utils/unique";

/**
 * Everybody opens your list, and has to see the objects that the rules allow, no more and no less. That is the test for a query with `where()`.
 *
 * `rows` are all objects in the database of the test. `ask` gives the ids that came out of the list.
 *
 * @example
 * ```ts
 * const problems = await attackList({
 *   grant,
 *   type: "ticket",
 *   action: "read",
 *   rows,
 *   ask: async ({ person }) => (await list(person)).map(({ id }) => id),
 * });
 *
 * expect(problems).toEqual([]); // or ["editor of another team sees k1"]
 * ```
 */
export function attackList<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: { grant: Grant<Rules>; type: Type } & AttackListOptions<Rules, Type>,
): Promise<string[]>;

export async function attackList({
  grant,
  type,
  action,
  rows,
  ask,
  people,
  ...options
}: {
  grant: AnyGrant;
  type: string;
  action: string;
  rows: object[];
  ask: (attempt: { person: TestPerson }) => string[] | Promise<string[]>;
} & AnyPeopleOption): Promise<string[]> {
  const everybody = joinPeople({ grant, type, rows, people, ...options });

  if (rows.length === 0 || everybody.length === 0) {
    return [NOTHING_ASKED];
  }

  const problems: string[] = [];

  for (const person of everybody) {
    if (isEnough(grant, problems)) {
      return problems;
    }

    const seen = await ask({ person });

    const allowed = rows.flatMap((row) => {
      if (!askRules(grant, person, { name: `${type}.${action}`, row })) {
        return [];
      }

      return [getId(row)];
    });

    const known = rows.map(getId);

    problems.push(
      ...unique(seen).flatMap((id) => {
        if (!known.includes(id)) {
          return [`${person.name} sees ${id}, which is not in \`rows\``];
        }

        if (!allowed.includes(id)) {
          return [`${person.name} sees ${id}`];
        }

        if (seen.indexOf(id) !== seen.lastIndexOf(id)) {
          return [`${person.name} sees ${id} twice`];
        }

        return [];
      }),
      ...allowed.flatMap((id) => {
        if (seen.includes(id)) {
          return [];
        }

        return [`${person.name} does not see ${id}`];
      }),
    );
  }

  return problems;
}
