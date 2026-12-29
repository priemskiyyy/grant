import type { Grant } from "src/Grant";
import { readResources } from "src/rules/readResources";
import { addElsewhere } from "src/testing/internal/addElsewhere";
import { addEnds } from "src/testing/internal/addEnds";
import { ask as askRules } from "src/testing/internal/ask";
import { askGive } from "src/testing/internal/askGive";
import { getId } from "src/testing/internal/getId";
import { isEnough } from "src/testing/internal/isEnough";
import { joinPeople } from "src/testing/internal/joinPeople";
import { nameRole } from "src/testing/internal/nameRole";
import { NOTHING_ASKED } from "src/testing/internal/NOTHING_ASKED";
import type { AttackGiveOptions } from "src/types/AttackGiveOptions";
import type { AnyGrant } from "src/types/AnyGrant";
import type { AnyPeopleOption } from "src/types/AnyPeopleOption";
import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { TestPerson } from "src/types/TestPerson";
import { unique } from "src/utils/unique";

type Attempt = {
  person: TestPerson;
  role: Held["role"];
  row: object;
  until: number | null;
};

/** So late that no test sees it. */
const LATER = Date.UTC(2100, 0);
const MINUTE = 60_000;

/** When the roles of whoever gives end: once before every end that they give, and once with the last one. */
const listEnds = (untils: (number | null)[]) => {
  const given = untils.filter((until) => until !== null);

  if (given.length === 0) {
    return [LATER];
  }

  return [Math.min(...given) - MINUTE, Math.max(...given)];
};

/** The names of all roles that somebody can hold. */
const listRoles = (resources: Resources) =>
  unique(
    readResources(resources).flatMap((plan) => [...plan.roles.keys()]),
  ).filter((name) => name !== "anyone");

const describeAttempt = (
  { person, role, row, until }: Attempt,
  did: boolean,
) => {
  const how = until === null ? "" : ` until ${new Date(until).toISOString()}`;

  return `${person.name} ${did ? "could" : "could not"} give ${nameRole(role)} on ${getId(row)}${how}`;
};

/**
 * Everybody gives every role on your server, and has to be able to exactly when the rules let them: they may do `action`, and they give no more than they have, and not for longer.
 *
 * `ask` does it for real, over your route and your database, and says whether the role was given.
 *
 * @example
 * ```ts
 * const problems = await attackGive({
 *   grant,
 *   type: "team",
 *   action: "invite",
 *   rows: [team],
 *   ask: async ({ person, role, row }) =>
 *     (await invite({ person, role, team: row.id })).status === 200,
 * });
 *
 * expect(problems).toEqual([]); // or ["agent of this team could give lead on support"]
 * ```
 */
export function attackGive<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: { grant: Grant<Rules>; type: Type } & AttackGiveOptions<Rules, Type>,
): Promise<string[]>;

export async function attackGive({
  grant,
  type,
  action,
  rows,
  roles,
  untils = [null],
  ask,
  people,
  ...options
}: {
  grant: AnyGrant;
  type: string;
  action: string;
  rows: object[];
  roles?: Held["role"][];
  untils?: (number | null)[];
  ask: (attempt: Attempt) => boolean | Promise<boolean>;
} & AnyPeopleOption): Promise<string[]> {
  const all = [...listRoles(grant.resources), ...(options.custom ?? [])];

  const attempts = rows.flatMap((row) => {
    const isAllowed = (person: TestPerson) =>
      askRules(grant, person, { name: `${type}.${action}`, row });

    const everybody =
      people ??
      addEnds(
        addElsewhere(
          joinPeople({ grant, type, rows: [row], ...options }),
          all,
          isAllowed,
        ),
        listEnds(untils),
      );

    return everybody.flatMap((person) => {
      const allowed = isAllowed(person);

      return (roles ?? all).flatMap((role) =>
        untils.map((until) => ({
          attempt: { person, role, row, until },
          should: allowed && askGive(grant, person, { type, role, row, until }),
        })),
      );
    });
  });

  if (attempts.length === 0) {
    return [NOTHING_ASKED];
  }

  const problems: string[] = [];

  // One after the other, because they share one server and one table.
  for (const { attempt, should } of attempts) {
    if (isEnough(grant, problems)) {
      return problems;
    }

    const did = await ask(attempt);

    if (did !== should) {
      problems.push(describeAttempt(attempt, did));
    }
  }

  return problems;
}
