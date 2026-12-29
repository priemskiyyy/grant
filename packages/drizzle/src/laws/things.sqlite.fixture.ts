import type { Tree } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import {
  blob,
  customType,
  integer,
  numeric,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import fc from "fast-check";
import { askFor, askLimits } from "src/laws/questions.fixture";
import {
  ASKED_NUMBERS,
  ASKED_TEXTS,
  NUMBERS,
  TEXTS,
} from "src/laws/values.fixture";

/** An id with a word in front of it, and the database keeps only the number. */
const folderId = customType<{ data: string; driverData: number }>({
  dataType: () => "integer",
  toDriver: (value) => Number.parseInt(value.replace("fol_", ""), 10),
  fromDriver: (value) => `fol_${value}`,
});

export const things = sqliteTable("things", {
  key: integer("key").primaryKey(),
  text: text("text"),
  /** Its column says that `a` and `A` are the same. */
  lax: text("lax"),
  own: folderId("own"),
  boolean: integer("boolean", { mode: "boolean" }),
  integer: integer("integer"),
  real: real("real"),
  numeric: numeric("numeric", { mode: "number" }),
  time: integer("time", { mode: "timestamp" }),
  json: text("json", { mode: "json" }).$type<string[]>(),
  numbers: text("numbers", { mode: "json" }).$type<number[]>(),
  blob: blob("blob", { mode: "json" }).$type<{ by: string }>(),
});

export const TABLES = [
  `create table things (
    key integer primary key, text text, lax text collate nocase, own integer, boolean integer,
    integer integer, real real, numeric numeric, time integer, json text, numbers text, blob blob
  )`,
];

const pick = <Value>(values: Value[]) => fc.constantFrom(null, ...values);

const pickSome = <Value>(values: Value[]) =>
  fc.option(fc.array(fc.constantFrom(...values), { maxLength: 3 }));

/** What Drizzle would not write, because the types do not know of it. */
const raw = (...values: string[]) =>
  fc.constantFrom(...values.map((value) => sql.raw(value)));

// Some drivers stop at a larger whole number instead of rounding it.
const LARGE = [...NUMBERS, 2_147_483_648, Number.MAX_SAFE_INTEGER];

export const rows = fc.record({
  text: pick(TEXTS),
  lax: pick(TEXTS),
  own: pick(["fol_1", "fol_2"]),
  boolean: pick([true, false]),
  integer: pick(LARGE),
  real: pick([...LARGE, 0.1, 1.5, 1e300, 2 ** 53, 0.1 + 0.2]),
  numeric: pick([...LARGE, 0.1, 1.5]),
  time: pick([new Date(0)]),
  json: fc.oneof(
    pickSome(["a", "A", "b", 'a"b', "1", "true", "a\0b"]),
    raw("'null'", `'"a"'`, `'{"a": 1}'`, `'["a", null]'`, "'[null]'"),
    raw(`'[["a"]]'`, `'["b", {}]'`),
  ),
  numbers: fc.oneof(
    pickSome([0, 1, 10, 0.1, 1.5, -1]),
    raw("'[1.0, 2e0]'", "'[9007199254740993, 1]'", "'[1, null]'"),
    raw("'[0.30000000000000004]'"),
  ),
  blob: raw(
    "null",
    "cast('null' as blob)",
    "cast(' null ' as blob)",
    `cast('{"by": "ada"}' as blob)`,
    `cast('"null"' as blob)`,
  ),
});

/** Deeper than SQLite reads, and JavaScript does. */
const DEEP = `${"[".repeat(1100)}${"]".repeat(1100)}`;

/** Without `strict`, anything can be in a column. The query is stricter than the check there, and never the other way round. */
export const strays = fc.record({
  text: raw("x'61'", "'a' || char(0) || 'b'", "'a'"),
  lax: raw("x'61'", "'a'"),
  boolean: raw("2", "'true'", "1.5"),
  integer: raw("'a'", "1.5", "x'31'", "9e999", "-9e999"),
  real: raw("'a'", "9e999", "-9e999", "x'31'"),
  numeric: raw("'a'", "9e999"),
  json: raw(
    "'[1]'",
    `'["a", 1]'`,
    "'[true]'",
    "'[false, null]'",
    `'["10", 10]'`,
    "'[1e999]'",
    `'${DEEP}'`,
  ),
  numbers: raw(`'["1"]'`, "'[true]'", "'[1e999]'", "'[[1]]'"),
  blob: raw(`cast('${DEEP}' as blob)`),
});

/** Every question that a rule can ask about one column. */
export const questions = [
  ...askFor({ field: "text", op: "is", values: [null, ...ASKED_TEXTS] }),
  ...askFor({ field: "lax", op: "is", values: [null, ...ASKED_TEXTS] }),
  ...askFor({ field: "own", op: "is", values: [null, "fol_1", "fol_3"] }),
  ...askFor({ field: "boolean", op: "is", values: [null, true, false] }),
  ...["integer", "real", "numeric"].flatMap((field) => [
    ...askFor({ field, op: "is", values: [null, ...ASKED_NUMBERS] }),
    ...askLimits(field, ASKED_NUMBERS),
  ]),
  ...["time", "blob"].flatMap((field) =>
    askFor({ field, op: "is", values: [null] }),
  ),
  ...askFor({
    field: "json",
    op: "has",
    values: [null, "a", "b", 'a"b', "1", "\ud800", "a\0b"],
  }),
  ...askFor({
    field: "numbers",
    op: "has",
    values: [null, 0, 1, 10, 0.1, 1.5, 0.1 + 0.2, 2 ** 53, 1e300],
  }),
];

/** Questions of which the types say something else. */
export const strayQuestions: Tree[] = [
  // Two types at once.
  { or: askFor({ field: "json", op: "has", values: ["a", 1] }) },
  { or: askFor({ field: "json", op: "has", values: ["a", "b", null] }) },
  { or: askFor({ field: "numbers", op: "has", values: [1, 0.1, null] }) },
  { or: askFor({ field: "integer", op: "is", values: [1, "1", null] }) },
  ...askFor({
    field: "json",
    op: "has",
    values: [1, 10, 2 ** 53, true, false],
  }),
  ...askFor({ field: "numbers", op: "has", values: ["1", true, false] }),
  ...askFor({ field: "text", op: "is", values: [1, 10, true] }),
  ...askFor({ field: "integer", op: "is", values: ["1", "10", true] }),
  ...askFor({ field: "boolean", op: "is", values: [1, 0, "true"] }),
];
