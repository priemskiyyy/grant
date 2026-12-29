import type { Tree } from "@priemskiyyy/grant";
import type { SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import fc from "fast-check";
import { chunk } from "src/laws/chunk.fixture";
import { createTrees } from "src/laws/createTrees.fixture";
import { findDifferences } from "src/laws/findDifferences.fixture";
import { listConditions } from "src/laws/listConditions.fixture";
import { RUNS } from "src/laws/runs.fixture";
import {
  questions,
  rows as somethings,
  strayQuestions,
  strays as strayThings,
  TABLES,
  things,
} from "src/laws/things.postgres.fixture";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";

const { pool, close } = await openPostgres();
const db = drizzle({ client: pool });

const read = async () => db.select().from(things);

/** From this key on, a column has what its type does not know of. */
const STRAY = 1000;

let rows: Awaited<ReturnType<typeof read>>;

const ask = (conditions: SQL[]) =>
  db.select({ key: things.key, ...listConditions(conditions) }).from(things);

const prove = async (trees: Tree[]) => {
  const honest = rows.filter(({ key }) => key < STRAY);
  const options = { trees, rows: honest, columns: things, ask };

  expect(await findDifferences(options)).toEqual([]);
};

const proveStrays = async (trees: Tree[]) => {
  const options = { trees, rows, columns: things, ask, isStrict: true };

  expect(await findDifferences(options)).toEqual([]);
};

const strange = [...questions, ...strayQuestions];

beforeAll(async () => {
  for (const table of TABLES) {
    await pool.query(table);
  }

  await db
    .insert(things)
    .values(
      fc.sample(somethings, 200).map((thing, key) => ({ key, ...thing })),
    );

  await db
    .insert(things)
    .values(
      fc
        .sample(strayThings, 50)
        .map((thing, index) => ({ key: STRAY + index, ...thing })),
    );

  rows = await read();
});

afterAll(close);

test("law 1 in Postgres: every question about one column", async () => {
  for (const trees of chunk(questions, 50)) {
    await prove(trees);
    await prove(trees.map((no) => ({ no })));
  }
});

test("law 1 in Postgres: random rules", async () => {
  const trees = fc.array(createTrees(questions), {
    minLength: 5,
    maxLength: 5,
  });

  await fc.assert(fc.asyncProperty(trees, prove), { numRuns: RUNS / 5 });
});

test("the query never finds more than the check allows, whatever the types say", async () => {
  for (const trees of chunk(strange, 50)) {
    await proveStrays(trees);
    await proveStrays(trees.map((no) => ({ no })));
  }

  const trees = fc.array(createTrees(strange), { minLength: 5, maxLength: 5 });

  await fc.assert(fc.asyncProperty(trees, proveStrays), { numRuns: RUNS / 5 });
});
