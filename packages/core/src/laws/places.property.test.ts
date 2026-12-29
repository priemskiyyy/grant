import fc from "fast-check";
import { RUNS } from "src/laws/runs.fixture";
import { createRights } from "src/rights/createRights";
import { give } from "src/rights/give";
import { question } from "src/rights/question";
import { readResources } from "src/rules/readResources";
import type { Kept } from "src/types/Kept";
import { expect, test } from "vitest";

/*
 * Law 4 in a world of places: teams in folders, folders in folders, projects in between.
 *
 * Every object is in one other object, and its row says what follows from that:
 *
 *   in_folder     // the next folder around it
 *   all_folder    // every folder around it
 *   shared_folder // not where it is, but who it is shared with. What is inside has another one
 *
 * Rules may say which of them is a share, `{ shared: "shared_folder" }`, and then the other one is where it is.
 *
 * The rules say which of these fields count, and no row contradicts another one. When the rules say that no folder is in a folder, a list of folders is not what is around something, but where it is at once, so it has a stranger in it.
 */

const TYPES = ["team", "folder", "ticket"];

const WAYS = {
  nothing: () => [],
  next: (type: string) => [`in_${type}`],
  all: (type: string) => [{ has: `all_${type}` }],
  "next and shared": (type: string) => [`in_${type}`, `shared_${type}`],
  "all and shared": (type: string) => [
    { has: `all_${type}` },
    `shared_${type}`,
  ],
  "next and a share": (type: string) => [
    `in_${type}`,
    { shared: `shared_${type}` },
  ],
  "all and a share": (type: string) => [
    { shared: { has: `guests_${type}` } },
    { has: `all_${type}` },
  ],
  "a share": (type: string) => [{ shared: `shared_${type}` }],
};

type WayName = keyof typeof WAYS;

const wayNames: fc.Arbitrary<WayName> = fc.constantFrom(
  "nothing",
  "next",
  "all",
  "next and shared",
  "all and shared",
  "next and a share",
  "all and a share",
  "a share",
);

const ways = fc.tuple(wayNames, wayNames, wayNames);

type Ways = [WayName, WayName, WayName][];

const createPlans = (all: Ways) =>
  readResources(
    Object.fromEntries(
      TYPES.map((type, at) => [
        type,
        {
          can: ["see", "change"],
          roles: { editor: "everything", viewer: ["see"] },
          inside: Object.fromEntries(
            TYPES.flatMap((parent, index) => {
              const name = all[at]?.[index] ?? "nothing";

              if (name === "nothing") {
                return [];
              }

              return [[parent, WAYS[name](parent)]];
            }),
          ),
        },
      ]),
    ),
  );

/** Whether the rules know where something is, and not only who it is shared with. */
const isPlace = (way: WayName | undefined) =>
  way !== undefined && way !== "nothing" && way !== "a share";

/** Whether something of this type can be in another one of its type, also with something in between. */
const canNest = (all: Ways, type: string) => {
  const isIn = (from: number, to: number) => isPlace(all[from]?.[to]);
  const start = TYPES.indexOf(type);
  const steps = TYPES.map((_, at) => at);
  const direct = steps.filter((at) => isIn(start, at));

  const reached = steps.reduce<number[]>(
    (found) => [
      ...found,
      ...steps.filter((at) => found.some((one) => isIn(one, at))),
    ],
    direct,
  );

  return reached.includes(start);
};

type Node = {
  type: string;
  id: string;
  /** What it is in, the next one first. */
  around: Node[];
  shared: { [type: string]: string };
};

/** Grows a world. A place is only in something that the rules know a way to. */
const createWorld = (
  all: Ways,
  seeds: { type: number; parent: number; shared: number }[],
) => {
  const world: Node[] = [];

  for (const [index, seed] of seeds.entries()) {
    const type = TYPES[seed.type] ?? "team";
    const parent = world[seed.parent % Math.max(world.length, 1)];

    const isPossible =
      parent !== undefined &&
      isPlace(all[seed.type]?.[TYPES.indexOf(parent.type)]);

    world.push({
      type,
      id: `${type}${index}`,
      around: isPossible ? [parent, ...parent.around] : [],
      shared: Object.fromEntries(
        TYPES.map((one) => [one, `${one}${seed.shared % seeds.length}`]),
      ),
    });
  }

  return world;
};

const toRow = (ways: Ways, { id, around, shared }: Node): object => ({
  id,
  ...Object.fromEntries(
    TYPES.flatMap((type): [string, unknown][] => {
      const all = around.flatMap((one) => {
        if (one.type !== type) {
          return [];
        }

        return [one.id];
      });

      return [
        [`in_${type}`, all[0] ?? null],
        [`all_${type}`, canNest(ways, type) ? all : [...all, shared[type]]],
        [`shared_${type}`, shared[type]],
        [`guests_${type}`, [shared[type]]],
      ];
    }),
  ),
});

test("law 4: nobody gives a role on a place that works on something in there where their own does not", () => {
  const answers = { yes: 0, no: 0 };

  fc.assert(
    fc.property(
      fc.tuple(ways, ways, ways),
      fc.array(
        fc.record({ type: fc.nat(2), parent: fc.nat(9), shared: fc.nat(9) }),
        { minLength: 3, maxLength: 8 },
      ),
      fc.nat(9),
      fc.nat(9),
      (all, seeds, mine, wanted) => {
        const plans = createPlans(all);
        const world = createWorld(all, seeds);
        const place = world[wanted % world.length];
        // Somebody far away has nothing to give, so it is a place around this one.
        const near = [place, ...(place?.around ?? []), ...world];
        const own = near[mine % near.length];
        const plan = plans.find(({ type }) => type === place?.type);

        if (place === undefined || own === undefined || plan === undefined) {
          return;
        }

        const hold = ({ type, id }: Node): Kept[] => [
          { role: "editor", on: { type, id } },
        ];

        const who = { id: "ada" };

        const { status } = give({
          plan,
          plans,
          person: { who, held: hold(own) },
          now: 0,
          role: "editor",
          on: toRow(all, place),
          until: undefined,
        });

        if (status !== "yes") {
          answers.no += 1;

          return;
        }

        answers.yes += 1;

        const [giver, receiver] = [own, place].map((node) =>
          createRights({
            plans,
            person: { who, held: hold(node) },
            now: () => 0,
            tell: () => {},
          }),
        );

        for (const node of world) {
          const row = toRow(all, node);

          const may = (rights: object | undefined) =>
            question(rights ?? {}, `${node.type}.change`)?.(row).status;

          expect({
            node: node.id,
            theirs: may(receiver),
            mine: may(giver),
          }).not.toEqual({ node: node.id, theirs: "yes", mine: "no" });
        }
      },
    ),
    { numRuns: RUNS },
  );

  expect(answers.yes).toBeGreaterThan(answers.no / 10);
});
