import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import type { Kind } from "src/types/Kind";

const write = (letter: string, code: string) =>
  String.raw`(${letter}|\\u00${code})`;

const SPACE = String.raw`( |\\[tnr]|\\u00(20|09|0[aA]|0[dD]))*`;

/** A text of JSON that says null, also with spaces around it or with codes instead of letters. */
const NULL = [
  '^\\s*"',
  SPACE,
  write("n", "6[eE]"),
  write("u", "75"),
  write("l", "6[cC]"),
  write("l", "6[cC]"),
  SPACE,
  '"\\s*$',
].join("");

/** When a column with JSON in it is null. JSON has a null of its own, and for the code that one is null as well. */
export const createJson = (
  column: SQLWrapper,
  type: "json" | "jsonb",
): Pick<Kind, "isNull" | "isThere"> => {
  const found = sql`${sql.raw(type)}_typeof(${column})`;

  // Drizzle 0 reads a text once more, so `"null"` is null for the code, and is there in Drizzle 1. Nobody is sure about it.
  // Only the way it is written is looked at: Postgres keeps `"\u0000"` in `json`, and stops the whole query when somebody wants the text of it.
  const isSure = sql`${column}::text !~ ${NULL}`;

  return {
    isNull: sql`(${column} is null or ${found} = 'null')`,
    isThere: sql`(${found} in ('object', 'array', 'number', 'boolean') or (${found} = 'string' and ${isSure}))`,
  };
};
