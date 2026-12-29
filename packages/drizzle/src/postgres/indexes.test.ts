import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { writeWhere } from "src/writeWhere";
import { afterAll, beforeAll, expect, test } from "vitest";

const indexed = pgTable("indexed", {
  id: uuid("id").primaryKey(),
  team: text("team"),
  size: integer("size"),
  share: doublePrecision("share"),
  tags: text("tags").array(),
  json: jsonb("json").$type<string[]>(),
});

const { pool, close } = await openPostgres();

const db = drizzle({ client: pool });

const ID = "00000000-0000-4000-8000-000000000001";

/** Which indexes a query uses, when Postgres does what it can to avoid reading the whole table. */
const explain = async (where: SQL) => {
  const { rows } = await db.execute<{ "QUERY PLAN": string }>(
    sql`explain ${db.select().from(indexed).where(where)}`,
  );

  const plan = rows.map((row) => row["QUERY PLAN"]).join("\n");

  return [...plan.matchAll(/(?:using|on) (indexed_\w+)/g)].map(
    ([, name]) => name,
  );
};

const write = (tree: Parameters<typeof writeWhere>[0]["tree"]) =>
  writeWhere({ tree, fields: [], columns: indexed });

beforeAll(async () => {
  for (const line of [
    `create table indexed (
      id uuid primary key, team text, size int, share double precision, tags text[], json jsonb
    )`,
    "create index indexed_team on indexed (team)",
    "create index indexed_size on indexed (size)",
    "create index indexed_share on indexed (share)",
    "create index indexed_tags on indexed using gin (tags)",
    "create index indexed_json on indexed using gin (json)",
    "set enable_seqscan = off",
  ]) {
    await pool.query(line);
  }
});

afterAll(close);

test("an index is used for everything that a rule finds", async () => {
  const plans = {
    id: await explain(write({ field: "id", op: "is", value: ID })),
    team: await explain(write({ field: "team", op: "is", value: "a" })),
    nothing: await explain(write({ field: "team", op: "is", value: null })),
    teams: await explain(
      write({
        or: ["a", "b"].map((value) => ({ field: "team", op: "is", value })),
      }),
    ),
    size: await explain(write({ field: "size", op: "lte", value: 10 })),
    share: await explain(write({ field: "share", op: "gte", value: 0.5 })),
    tags: await explain(write({ field: "tags", op: "has", value: "a" })),
    json: await explain(write({ field: "json", op: "has", value: "a" })),
    "one of two": await explain(
      write({
        or: [
          { field: "id", op: "is", value: ID },
          { field: "team", op: "is", value: "a" },
        ],
      }),
    ),
  };

  expect(plans).toEqual({
    id: ["indexed_pkey"],
    team: ["indexed_team"],
    nothing: ["indexed_team"],
    teams: ["indexed_team"],
    size: ["indexed_size"],
    share: ["indexed_share"],
    tags: ["indexed_tags"],
    json: ["indexed_json"],
    "one of two": ["indexed_pkey", "indexed_team"],
  });
});

test("`is not distinct from` would use none, and this is why there is `=`", async () => {
  expect(await explain(sql`${indexed.team} is not distinct from 'a'`)).toEqual(
    [],
  );
});
