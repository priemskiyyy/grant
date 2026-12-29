import { isSame } from "src/living/isSame";
import { findPlan } from "src/testing/internal/findPlan";
import { ANOTHER } from "src/testing/internal/ANOTHER";
import { ORIGINS } from "src/testing/internal/ORIGINS";
import { listMixed } from "src/testing/internal/listMixed";
import { listParents } from "src/testing/internal/listParents";
import type { ActionNames } from "src/types/ActionNames";
import type { AnyGrant } from "src/types/AnyGrant";
import type { CustomRole } from "src/types/CustomRole";
import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { RowOf } from "src/types/RowOf";
import type { TestPerson } from "src/types/TestPerson";
import type { Who } from "src/types/Who";
import type { WhoOption } from "src/types/WhoOption";

const EVERYWHERE: Held["on"] = "everywhere";

type Named = { name: string; on: Held["on"] };

/** "the team", or "the team t1" when it is in several. */
const nameParent = (type: string, id: string, ids: string[]) => {
  if (ids.length === 1) {
    return `the ${type}`;
  }

  return `the ${type} ${id}`;
};

/**
 * The people who come to a real server: a guest, somebody without a role, every role in the right place, in the wrong one, and after it has ended, and somebody with a small role here and a bigger one somewhere else.
 *
 * @example
 * ```ts
 * createPeople({ grant, type: "ticket", row }).map(({ name }) => name);
 * // ["a guest", "somebody without a role", "editor everywhere", "editor of another team", ...]
 * ```
 */
export function createPeople<
  Rules extends Resources,
  Type extends keyof Rules & string,
>(
  options: {
    grant: { resources: Rules };
    type: Type;
    /** The object that they come for. It says which team is the right one. */
    row: RowOf<Rules[Type]>;
    /** Roles that somebody put together in your app. They come like every other one. */
    custom?: CustomRole<ActionNames<Rules>>[];
  } & WhoOption<Rules>,
): TestPerson<Rules>[];

export function createPeople({
  grant,
  type,
  row,
  who = { id: "somebody" },
  custom = [],
}: {
  grant: Pick<AnyGrant, "resources">;
  type: string;
  row: object;
  who?: Who;
  custom?: CustomRole[];
}): TestPerson[] {
  const { resources } = grant;
  const plan = findPlan(ORIGINS.get(resources) ?? resources, type);
  const id = `${Reflect.get(row, "id")}`;

  const parents = listParents(plan, row);

  const all: Named[] = [
    { name: "everywhere", on: EVERYWHERE },
    { name: `of this ${type}`, on: { type, id } },
    { name: `of another ${type}`, on: { type, id: ANOTHER } },
    ...parents.flatMap((parent): Named[] => [
      ...parent.ids.map((one) => ({
        name: `of ${nameParent(parent.type, one, parent.ids)}`,
        on: { type: parent.type, id: one },
      })),
      {
        name: `of another ${parent.type}`,
        on: { type: parent.type, id: ANOTHER },
      },
      {
        // For a server that compares ids and forgets what they are of.
        name: `of a ${parent.type} with the id of this ${type}`,
        on: { type: parent.type, id },
      },
    ]),
  ];

  // A folder inside of a folder is of its own type once more.
  const places = all.filter(
    ({ on }, at) => all.findIndex((one) => isSame(one.on, on)) === at,
  );

  const here = [
    { name: `of this ${type}`, type, id },
    ...parents.flatMap((parent) =>
      parent.ids.slice(0, 1).map((one) => ({
        name: `of ${nameParent(parent.type, one, parent.ids)}`,
        type: parent.type,
        id: one,
      })),
    ),
  ];

  const roles = [
    ...[...plan.roles].flatMap(([role, { isEverything, rules }]) => {
      if (role === "anyone") {
        return [];
      }

      const size = isEverything ? plan.can.length : rules.size;

      return [{ name: role, role, size }];
    }),
    ...custom.map((role) => ({
      name: role.name,
      role,
      size: role.can.filter((name) => name.startsWith(`${type}.`)).length,
    })),
  ];

  return [
    { name: "a guest", loaded: { who: null, held: [] } },
    { name: "somebody without a role", loaded: { who, held: [] } },
    ...roles.flatMap(({ name, role }) => [
      ...places.map((place) => ({
        name: `${name} ${place.name}`,
        loaded: { who, held: [{ role, on: place.on }] },
      })),
      {
        name: `${name} until yesterday`,
        loaded: { who, held: [{ role, on: EVERYWHERE, until: 1 }] },
      },
    ]),
    ...listMixed({ roles, here, another: ANOTHER }).map(({ name, held }) => ({
      name,
      loaded: { who, held },
    })),
  ];
}
