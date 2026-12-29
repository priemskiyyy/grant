import type { Leaf, Tree } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { TABLES, things } from "src/laws/things.postgres.fixture";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { writeWhere } from "src/writeWhere";
import { afterAll, beforeAll, expect, test } from "vitest";

const { pool, close } = await openPostgres();
const db = drizzle({ client: pool });

beforeAll(async () => {
  for (const table of TABLES) {
    await pool.query(table);
  }
});

afterAll(close);

type Case = {
  /** What is in the column of the question, as Postgres writes it. */
  kept: string;
  leaf: Leaf;
  /** Whether a query for this finds the row, and whether one for the opposite does. When nobody is sure, neither may. */
  found: [yes: boolean, no: boolean];
};

// The laws meet these with random rows, so one run may miss what the next one finds. Here they are every time.
test.each<[name: string, Case]>([
  [
    "a text and a number are not different, but unclear",
    {
      kept: "'1'",
      leaf: { field: "text", op: "is", value: 1 },
      found: [false, false],
    },
  ],
  [
    "NaN is no number",
    {
      kept: "'NaN'",
      leaf: { field: "double", op: "is", value: 1 },
      found: [false, false],
    },
  ],
  [
    "a real is the number that the driver reads",
    {
      kept: "0.1",
      leaf: { field: "real", op: "is", value: 0.1 },
      found: [true, false],
    },
  ],
  [
    "no text has a zero in it",
    {
      kept: "'a'",
      leaf: { field: "text", op: "is", value: "a\0b" },
      found: [false, true],
    },
  ],
  [
    "no enum has a word that it does not know",
    {
      kept: "'small'",
      leaf: { field: "size", op: "is", value: "tiny" },
      found: [false, true],
    },
  ],
  [
    "in a list of lists there are lists",
    {
      kept: "'{{a,b},{c,d}}'",
      leaf: { field: "texts", op: "has", value: "a" },
      found: [false, false],
    },
  ],
  [
    "Drizzle reads a null in a list of numbers as zero",
    {
      kept: "'{1,NULL}'",
      leaf: { field: "larges", op: "has", value: null },
      found: [false, false],
    },
  ],
  [
    "a list of JSON with something else in it is unclear",
    {
      kept: `'["b", {}]'`,
      leaf: { field: "json", op: "has", value: "a" },
      found: [false, false],
    },
  ],
  [
    "a number that is too large stops nobody's list",
    {
      kept: "'{1e400}'",
      leaf: { field: "numerics", op: "has", value: 1 },
      found: [false, false],
    },
  ],
])("%s", async (_, { kept, leaf, found }) => {
  await db.delete(things);
  await db.insert(things).values({ key: 1, [leaf.field]: sql.raw(kept) });

  const isFound = async (tree: Tree) => {
    const where = writeWhere({ tree, fields: [], columns: things });

    return (await db.select().from(things).where(where)).length === 1;
  };

  expect([await isFound(leaf), await isFound({ no: leaf })]).toEqual(found);
});
