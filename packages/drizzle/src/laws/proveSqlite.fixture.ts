import type { Tree } from "@priemskiyyy/grant";
import type { SQL } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import fc from "fast-check";
import { chunk } from "src/laws/chunk.fixture";
import { createTrees } from "src/laws/createTrees.fixture";
import { findDifferences } from "src/laws/findDifferences.fixture";
import { listConditions } from "src/laws/listConditions.fixture";
import {
  questions,
  rows as somethings,
  strayQuestions,
  strays,
  things,
} from "src/laws/things.sqlite.fixture";
import { expect } from "vitest";

/** From this key on, a column has what its type does not know of. */
const STRAY = 1000;

/** D1 takes a hundred parameters, and a row has eleven columns. */
const ROWS = 8;

/** Fills the table, and gives the laws of it. */
export const proveSqlite = async (db: DrizzleD1Database, numRuns: number) => {
  const honest = fc
    .sample(somethings, 200)
    .map((thing, key) => ({ key, ...thing }));

  const stray = fc
    .sample(strays, 50)
    .map((thing, index) => ({ key: STRAY + index, ...thing }));

  await db.delete(things);

  for (const some of [...chunk(honest, ROWS), ...chunk(stray, ROWS)]) {
    await db.insert(things).values(some);
  }

  const all = await db.select().from(things);
  const rows = all.filter(({ key }) => key < STRAY);

  const ask = async (conditions: SQL[]) =>
    db.select({ key: things.key, ...listConditions(conditions) }).from(things);

  const prove = async (trees: Tree[]) => {
    const options = { trees, columns: things, ask };

    expect(await findDifferences({ ...options, rows })).toEqual([]);
  };

  const proveStrays = async (trees: Tree[]) => {
    const options = { trees, columns: things, ask, isStrict: true };

    expect(await findDifferences({ ...options, rows: all })).toEqual([]);
  };

  const strange = [...questions, ...strayQuestions];

  return {
    oneColumn: async () => {
      for (const trees of chunk(questions, 20)) {
        await prove(trees);
        await prove(trees.map((no) => ({ no })));
      }
    },

    random: () =>
      fc.assert(
        fc.asyncProperty(createTrees(questions), (tree) => prove([tree])),
        { numRuns },
      ),

    strays: async () => {
      for (const trees of chunk(strange, 20)) {
        await proveStrays(trees);
        await proveStrays(trees.map((no) => ({ no })));
      }

      await fc.assert(
        fc.asyncProperty(createTrees(strange), (tree) => proveStrays([tree])),
        { numRuns },
      );
    },
  };
};
