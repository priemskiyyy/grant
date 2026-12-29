import type { Leaf, Tree } from "@priemskiyyy/grant";
import { getTableColumns, sql } from "drizzle-orm";
import { int, mysqlTable } from "drizzle-orm/mysql-core";
import * as pg from "drizzle-orm/pg-core";
import * as sqlite from "drizzle-orm/sqlite-core";
import { writeWhere } from "src/writeWhere";
import { expect, test } from "vitest";

const own = pg.customType<{ data: string }>({ dataType: () => "citext" });
const bytes = sqlite.customType<{ data: string }>({ dataType: () => "blob" });

const things = pg.pgTable("things", {
  char: pg.char("char", { length: 3 }),
  date: pg.date("date"),
  time: pg.timestamp("time", { mode: "string" }),
  large: pg.bigint("large", { mode: "bigint" }),
  json: pg.json("json").$type<string[]>(),
  jsonb: pg.jsonb("jsonb"),
  own: own("own"),
  text: pg.text("text"),
  texts: pg.text("texts").array(),
  numbers: pg.numeric("numbers").array(),
});

const others = sqlite.sqliteTable("others", {
  numeric: sqlite.numeric("numeric"),
  blob: sqlite.blob("blob", { mode: "json" }),
  time: sqlite.integer("time", { mode: "timestamp" }),
  own: bytes("own"),
  text: sqlite.text("text"),
});

const ask = (columns: object, tree: Leaf) => () =>
  writeWhere({ tree, fields: [tree.field], columns });

test("a column that the database compares in another way is refused, and says what to do", () => {
  const is = (field: string): Leaf => ({ field, op: "is", value: "a" });
  const has = (field: string): Leaf => ({ field, op: "has", value: "a" });
  const messages: string[] = [];

  for (const [columns, leaf] of [
    [things, is("char")],
    [things, is("date")],
    [things, is("time")],
    [things, is("large")],
    [things, has("json")],
    [things, is("jsonb")],
    [things, is("own")],
    [things, is("texts")],
    [things, has("text")],
    [things, { field: "text", op: "lte", value: 1 }],
    [things, has("numbers")],
    [others, is("numeric")],
    [others, has("blob")],
    [others, is("time")],
    [others, is("own")],
    [others, has("text")],
    [things, is("team")],
    [{ team: sql`now()` }, is("team")],
    [mysqlTable("other", { team: int("team") }), is("team")],
  ] satisfies [object, Leaf][]) {
    try {
      ask(columns, leaf)();
      messages.push(`${leaf.field}: nobody refused it`);
    } catch (error) {
      messages.push(`${error}`);
    }
  }

  expect(messages).toEqual([
    'GrantError: Grant: a rule compares "char", and its column is a PgChar. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "date", and its column is a PgDateString. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "time", and its column is a PgTimestampString. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "large", and its column is a PgBigInt64. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "json", and its column is a PgJson. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "jsonb", and its column is a PgJsonb. In JSON, only a list can be asked for what it has. Give the value a column of its own.',
    'GrantError: Grant: a rule compares "own", and its column is a PgCustomColumn. Of an own type, only text, varchar, uuid, smallint and integer are known, and only whether they are equal.',
    'GrantError: Grant: a rule compares "texts", and its column is a PgText. It is a list, so ask what it has.',
    'GrantError: Grant: a rule compares "text", and its column is a PgText. It is one value and no list, and only numbers have a limit.',
    'GrantError: Grant: a rule compares "text", and its column is a PgText. It is one value and no list, and only numbers have a limit.',
    'GrantError: Grant: a rule compares "numbers", and its column is a PgNumeric. Only null can be compared there, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "numeric", and its column is a SQLiteNumeric. It cannot be compared like this, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "blob", and its column is a SQLiteBlobJson. It cannot be compared like this, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "time", and its column is a SQLiteTimestamp. It cannot be compared like this, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule compares "own", and its column is a SQLiteCustomColumn. Of an own type, only text and integer are known, and only whether they are equal.',
    'GrantError: Grant: a rule compares "text", and its column is a SQLiteText. It cannot be compared like this, because the code and the database would not say the same. See the README for the types that work.',
    'GrantError: Grant: a rule looks at "team", and there is no column for it. Give drizzle() an object with all of them: { ...getTableColumns(table), team: other.team }.',
    'GrantError: Grant: a rule looks at "team", and there is no column for it. Give drizzle() an object with all of them: { ...getTableColumns(table), team: other.team }.',
    'GrantError: Grant: the column for "team" is a MySqlInt. drizzle() knows Postgres and SQLite.',
  ]);
});

test("null can be asked of every column", () => {
  for (const field of Object.keys(getTableColumns(things))) {
    expect(ask(things, { field, op: "is", value: null })).not.toThrow();
  }

  for (const field of Object.keys(getTableColumns(others))) {
    expect(ask(others, { field, op: "is", value: null })).not.toThrow();
  }
});

test("a field without a column is found, also when this person has no rule about it", () => {
  const tree: Tree = { and: [] };

  expect(() => writeWhere({ tree, fields: ["team"], columns: things })).toThrow(
    'a rule looks at "team", and there is no column for it',
  );
});

test("an own type that keeps a value as something else than a value finds nothing", () => {
  const odd = pg.customType<{ data: string; driverData: unknown }>({
    dataType: () => "text",
    toDriver: (value) => ({ value }),
  });

  const columns = pg.pgTable("odd", { odd: odd("odd") });
  const tree: Leaf = { field: "odd", op: "is", value: "a" };
  const nothing = writeWhere({ tree: { or: [] }, fields: [], columns });

  expect(ask(columns, tree)()).toEqual(nothing);
  expect(
    writeWhere({ tree: { and: [{ no: tree }] }, fields: [], columns }),
  ).toEqual(sql`${columns.odd} is null`);
});
