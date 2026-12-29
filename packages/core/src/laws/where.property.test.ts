import fc from "fast-check";
import { Grant } from "src/Grant";
import { RUNS } from "src/laws/runs.fixture";
import { ACTIONS, NOW, people, rules, things } from "src/laws/thing.fixture";
import { question } from "src/rights/question";
import { holds } from "src/trees/holds";
import type { Tree } from "src/types/Tree";
import { expect, test } from "vitest";

const listTrees = (tree: Tree): Tree[] => {
  if ("and" in tree) {
    return [tree, ...tree.and.flatMap(listTrees)];
  }

  if ("or" in tree) {
    return [tree, ...tree.or.flatMap(listTrees)];
  }

  if ("no" in tree) {
    return [tree, ...listTrees(tree.no)];
  }

  return [tree];
};

/** Whether a part of it could be left out. A database would have to find that out for every row. */
const isIdle = (tree: Tree) =>
  ("and" in tree && tree.and.length < 2) ||
  ("or" in tree && tree.or.length < 2);

test("law 1: where() finds exactly the objects that the check says yes to", () => {
  let found = 0;
  let asked = 0;

  fc.assert(
    fc.property(
      rules,
      people,
      fc.array(things, { minLength: 5, maxLength: 10 }),
      (resources, person, rows) => {
        const grant = new Grant({ resources, now: () => NOW });
        const rights = grant.with(person);

        for (const action of ACTIONS) {
          const ask = question(rights, `thing.${action}`);
          const tree = ask.where();
          const allowed = rows.filter((row) => ask(row).status === "yes");

          expect(rows.filter((row) => holds(tree, row))).toEqual(allowed);
          found += allowed.length;
          asked += rows.length;

          // `ever` is about the objects that could be, so it may only say no when nothing can be found.
          expect(ask.ever().status).toBe(
            "or" in tree && tree.or.length === 0 ? "no" : "yes",
          );

          const [top, ...parts] = listTrees(tree);

          expect(top === undefined || parts.some(isIdle)).toBe(false);
        }
      },
    ),
    { numRuns: RUNS },
  );

  // Neither all nor nothing.
  expect(found).toBeGreaterThan(asked / 20);
  expect(found).toBeLessThan(asked / 1.5);
});
