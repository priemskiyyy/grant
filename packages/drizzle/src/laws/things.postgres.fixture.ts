import type { Tree } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  customType,
  doublePrecision,
  integer,
  json,
  jsonb,
  numeric,
  pgEnum,
  pgSchema,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import fc from "fast-check";
import { askFor, askLimits } from "src/laws/questions.fixture";
import {
  ASKED_NUMBERS,
  ASKED_TEXTS,
  ASKED_UUIDS,
  NUMBERS,
  TEXTS,
  UUIDS,
} from "src/laws/values.fixture";

/** An id with a word in front of it, and the database keeps it without. */
const folderId = customType<{ data: string; driverData: string }>({
  dataType: () => "uuid",
  toDriver: (value) => value.replace("fol_", ""),
  fromDriver: (value) => `fol_${value}`,
});

const ownJson = customType<{ data: object; driverData: unknown }>({
  dataType: () => "jsonb",
});

const office = pgSchema("The office");
const size = pgEnum("size", ["small", "large"]);
const mood = office.enum('mo"od', ["good", "bad", "so, so"]);

export const things = pgTable("things", {
  key: integer("key").primaryKey(),
  text: text("text"),
  varchar: varchar("varchar", { length: 20 }),
  uuid: uuid("uuid"),
  own: folderId("own"),
  mood: mood("mood"),
  size: size("size"),
  boolean: boolean("boolean"),
  smallint: smallint("smallint"),
  integer: integer("integer"),
  bigint: bigint("bigint", { mode: "number" }),
  double: doublePrecision("double"),
  real: real("real"),
  numeric: numeric("numeric", { mode: "number" }),
  written: numeric("written"),
  time: timestamp("time"),
  texts: text("texts").array(),
  uuids: uuid("uuids").array(),
  moods: mood("moods").array(),
  booleans: boolean("booleans").array(),
  integers: integer("integers").array(),
  doubles: doublePrecision("doubles").array(),
  reals: real("reals").array(),
  larges: bigint("larges", { mode: "number" }).array(),
  numerics: numeric("numerics", { mode: "number" }).array(),
  json: jsonb("json").$type<string[]>(),
  plain: json("plain").$type<{ by: string }>(),
  ownJson: ownJson("own_json"),
});

export const TABLES = [
  `create schema "The office"`,
  `create type "The office"."mo""od" as enum ('good', 'bad', 'so, so')`,
  `create type size as enum ('small', 'large')`,
  `create table things (
    key int primary key, text text, varchar varchar(20), uuid uuid, own uuid,
    mood "The office"."mo""od", size size, boolean boolean, smallint smallint, integer integer, bigint bigint,
    "double" double precision, real real, numeric numeric, written numeric, time timestamp,
    texts text[], uuids uuid[], moods "The office"."mo""od"[], booleans boolean[], integers integer[],
    doubles double precision[], reals real[], larges bigint[], numerics numeric[], json jsonb, plain json, own_json jsonb
  )`,
];

const pick = <Value>(values: Value[]) => fc.constantFrom(null, ...values);

const pickSome = <Value>(values: Value[]) =>
  fc.option(fc.array(fc.constantFrom(...values), { maxLength: 3 }));

/** What Drizzle would not write, because the types do not know of it. */
const raw = (...values: string[]) =>
  fc.constantFrom(...values.map((value) => sql.raw(value)));

export const rows = fc.record({
  text: pick(TEXTS),
  varchar: pick(TEXTS),
  uuid: pick(UUIDS),
  own: pick(UUIDS.map((id) => `fol_${id}`)),
  mood: pick(mood.enumValues),
  size: pick(size.enumValues),
  boolean: pick([true, false]),
  smallint: pick(NUMBERS),
  integer: pick([...NUMBERS, 2_147_483_647, -2_147_483_648]),
  bigint: fc.oneof(
    pick([...NUMBERS, Number.MAX_SAFE_INTEGER]),
    raw(
      "9007199254740992",
      "9007199254740993",
      "9007199254740994",
      "-9007199254740993",
      "9223372036854775807",
    ),
  ),
  double: pick([...NUMBERS, 0.1, 1.5, 1e300, NaN, Infinity, -Infinity]),
  real: pick([...NUMBERS, 0.1, 1.5, 16_777_216, NaN, Infinity, -Infinity]),
  numeric: fc.oneof(
    pick([...NUMBERS, 0.1, 1.5]),
    raw("'NaN'", "9007199254740993", "0.1000000000000000000001"),
  ),
  written: pick(["10", "10.00", "0.1", "1", "NaN"]),
  time: pick([new Date(0)]),
  texts: fc.oneof(
    pickSome(["a", "A", "b", 'a"b', "a,b", "NULL", "1"]),
    raw("'{a,NULL}'", "'{NULL}'", "'{{a,b},{c,d}}'", "'[5:6]={a,b}'"),
  ),
  uuids: pickSome(UUIDS),
  moods: pickSome(mood.enumValues),
  booleans: pickSome([true, false]),
  integers: pickSome([-1, 0, 1, 10]),
  doubles: pickSome([0.1, 1, NaN, Infinity]),
  reals: pickSome([0.1, 1, 16_777_216]),
  larges: pickSome([0, 1, Number.MAX_SAFE_INTEGER]),
  numerics: pickSome([0, 0.1, 1]),
  json: fc.oneof(
    pickSome(["a", "A", "b", 'a"b', "1", "true"]),
    raw(
      "'null'",
      `'"a"'`,
      `'{"a": 1}'`,
      `'["a", null]'`,
      "'[null]'",
      `'[["a"]]'`,
      `'["b", {}]'`,
    ),
  ),
  plain: raw("null", "'null'", "' null '", `'{"by": "ada"}'`, "'0'", `'"a"'`),
  ownJson: raw("null", "'null'", `'{"by": "ada"}'`, "'false'"),
});

/** JSON of which the types say something else. The query is stricter than the check there, and never the other way round. */
export const strays = fc.record({
  // More digits than a number of JavaScript has.
  numeric: raw("1e400", "-1e400", "1e-400", "1.7976931348623159e308"),
  numerics: raw("'{1e400}'", "'{1,-1e400}'", "'{1e-400}'"),
  // Drizzle reads this null as zero.
  larges: raw("'{1,NULL}'"),
  json: raw(
    "'[1]'",
    `'["a", 1]'`,
    "'[1.0, 2]'",
    "'[9007199254740993, 1]'",
    "'[true]'",
    "'[false, null]'",
    "'[0.1, 1e300]'",
    "'[1e400, 1]'",
    "'[1e-400]'",
    `'["10", 10]'`,
    `'"null"'`,
    `'" null\\n"'`,
  ),
  plain: raw(`'"null"'`, `'"\\tnull "'`, `'"a\\u0000b"'`, `'"a\\ud800b"'`),
});

/** Every question that a rule can ask about one column. */
export const questions = [
  ...askFor({ field: "text", op: "is", values: [null, ...ASKED_TEXTS] }),
  ...askFor({ field: "varchar", op: "is", values: [null, ...ASKED_TEXTS] }),
  ...askFor({ field: "uuid", op: "is", values: [null, ...ASKED_UUIDS] }),
  ...askFor({
    field: "own",
    op: "is",
    values: [null, ...UUIDS.map((id) => `fol_${id}`)],
  }),
  ...askFor({
    field: "mood",
    op: "is",
    values: [null, ...mood.enumValues, "GOOD", ""],
  }),
  ...askFor({ field: "size", op: "is", values: [null, "small", "tiny"] }),
  ...askFor({ field: "boolean", op: "is", values: [null, true, false] }),
  ...["smallint", "integer", "bigint", "double", "real", "numeric"].flatMap(
    (field) => [
      ...askFor({ field, op: "is", values: [null, ...ASKED_NUMBERS] }),
      ...askLimits(field, ASKED_NUMBERS),
    ],
  ),
  ...askFor({
    field: "written",
    op: "is",
    values: [null, "10", "10.00", "10.0", "0.1", "NaN", "a"],
  }),
  ...["time", "plain", "ownJson"].flatMap((field) =>
    askFor({ field, op: "is", values: [null] }),
  ),
  ...askFor({
    field: "texts",
    op: "has",
    values: [null, "a", "b", 'a"b', "a,b", "NULL", "c", "\ud800", "a\0b"],
  }),
  ...askFor({ field: "uuids", op: "has", values: [null, ...ASKED_UUIDS] }),
  ...askFor({ field: "moods", op: "has", values: [null, "good", "GOOD"] }),
  ...askFor({ field: "booleans", op: "has", values: [null, true, false] }),
  ...["integers", "doubles", "reals", "larges", "numerics"].flatMap((field) =>
    askFor({
      field,
      op: "has",
      values: [null, 0, 0.1, 1, 10, 0.5, 16_777_216, 2 ** 53, 1e300],
    }),
  ),
  ...askFor({
    field: "json",
    op: "has",
    values: [null, "a", "b", 'a"b', "1", "\ud800", "a\0b"],
  }),
];

/** Questions about JSON of any type, and questions of which the types say something else. */
export const strayQuestions: Tree[] = [
  // Two types at once.
  { or: askFor({ field: "json", op: "has", values: ["a", 1] }) },
  { or: askFor({ field: "json", op: "has", values: ["a", "b", null] }) },
  { or: askFor({ field: "texts", op: "has", values: ["a", 1, null] }) },
  { or: askFor({ field: "integer", op: "is", values: [1, "1", null] }) },
  ...askFor({
    field: "json",
    op: "has",
    values: [null, "a", "1", "10", 0.1, 1, 10, 2 ** 53, 1e300, true, false],
  }),
  ...askFor({ field: "text", op: "is", values: [1, 10, true] }),
  ...askFor({ field: "integer", op: "is", values: ["1", "10", true] }),
  ...askFor({ field: "boolean", op: "is", values: [1, "true"] }),
  ...askFor({ field: "texts", op: "has", values: [1, true] }),
  ...askFor({ field: "integers", op: "has", values: ["1", true] }),
];
