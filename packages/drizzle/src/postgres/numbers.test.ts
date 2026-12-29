import type { Tree } from "@priemskiyyy/grant";
import { drizzle } from "drizzle-orm/node-postgres";
import { jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { openPostgres } from "src/postgres/openPostgres.fixture";
import { writeWhere } from "src/writeWhere";
import { afterAll, beforeAll, expect, test } from "vitest";

const { pool, close } = await openPostgres();
const db = drizzle({ client: pool });

const lists = pgTable("lists", {
  written: text("written").primaryKey(),
  json: jsonb("json").$type<number[]>(),
});

const LISTS = [
  "[1]",
  "[9007199254740991]",
  "[9007199254740992]",
  "[9007199254740993]",
  "[9007199254740994]",
  "[-9007199254740991]",
  "[-9007199254740992]",
  "[-9007199254740993]",
  "[-9007199254740994]",
  '["9007199254740992"]',
  '["-9007199254740992"]',
  "[1e400]",
  "[-1e400]",
  "[1e-400]",
];

beforeAll(async () => {
  await pool.query("create table lists (written text primary key, json jsonb)");

  await pool.query(
    "insert into lists select value, value::jsonb from unnest($1::text[]) as value",
    [LISTS],
  );
});

afterAll(close);

/** The lists that surely do not have this number, as somebody wrote them. */
const listWithout = async (value: number) => {
  const no: Tree = { field: "json", op: "has", value };
  const where = writeWhere({ tree: { no }, fields: [], columns: lists });
  const found = await db.select().from(lists).where(where);

  return LISTS.filter((list) => found.some(({ written }) => written === list));
};

// From 2^53 on, several numbers of the database are one for the code. Beyond the largest one, and below the smallest one, nobody is sure.
test.each([
  {
    value: 2 ** 53,
    unsure: ["[9007199254740992]", "[9007199254740993]"],
  },
  {
    value: -(2 ** 53),
    unsure: ["[-9007199254740992]", "[-9007199254740993]"],
  },
  { value: 0, unsure: [] },
])("a list of JSON is without $value", async ({ value, unsure }) => {
  const never = [
    ...unsure,
    '["9007199254740992"]',
    '["-9007199254740992"]',
    "[1e400]",
    "[-1e400]",
    "[1e-400]",
  ];

  expect(await listWithout(value)).toEqual(
    LISTS.filter((list) => !never.includes(list)),
  );
});
