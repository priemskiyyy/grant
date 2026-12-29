import type { Leaf, Tree } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Miniflare } from "miniflare";
import { TABLES, things } from "src/laws/things.sqlite.fixture";
import { writeWhere } from "src/writeWhere";
import { afterAll, expect, test } from "vitest";

/** D1, because it sends null for a number that JSON does not have, and the SQLite of Node does not. */
const server = new Miniflare({
  workers: [
    {
      config: {
        name: "grant",
        compatibilityDate: "2026-12-01",
        manifest: {
          mainModule: "worker.mjs",
          modulesRoot: "/",
          modules: {
            "worker.mjs": {
              type: "esm",
              contents: "export default { fetch: () => new Response() };",
            },
          },
        },
        env: { DB: { type: "d1", id: "DB" } },
      },
    },
  ],
});

const database = await server.getD1Database("DB");
const db = drizzle(database);

for (const table of TABLES) {
  await database.prepare(table).run();
}

afterAll(() => server.dispose());

type Case = {
  /** What is in the column of the question, as SQLite writes it. */
  kept: string;
  leaf: Leaf;
  /** Whether a query for this finds the row, and whether one for the opposite does. When nobody is sure, neither may. */
  found: [yes: boolean, no: boolean];
};

// The laws meet these with random rows, so one run may miss what the next one finds. Here they are every time.
test.each<[name: string, Case]>([
  [
    "bytes are no text",
    {
      kept: "x'61'",
      leaf: { field: "text", op: "is", value: "b" },
      found: [false, false],
    },
  ],
  [
    "a text with a zero in it is not only what stands before it",
    {
      kept: "'a' || char(0) || 'b'",
      leaf: { field: "text", op: "is", value: "b" },
      found: [false, false],
    },
  ],
  [
    "a text in a column of numbers is no large number",
    {
      kept: "'a'",
      leaf: { field: "integer", op: "gte", value: 1 },
      found: [false, false],
    },
  ],
  [
    "infinity arrives as null, so nobody says that it is there",
    {
      kept: "9e999",
      leaf: { field: "real", op: "is", value: null },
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
