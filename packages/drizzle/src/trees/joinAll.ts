import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { Fragment } from "src/types/Fragment";

const isQuery = (part: Fragment): part is SQL => typeof part !== "boolean";

/** Joins pieces with `and` or `or`. What is known already is left out, or decides. */
export const joinAll = (word: "and" | "or", parts: Fragment[]): Fragment => {
  const settling = word === "or";

  if (parts.includes(settling)) {
    return settling;
  }

  const [first, ...rest] = parts.filter(isQuery);

  if (first === undefined) {
    return !settling;
  }

  if (rest.length === 0) {
    return first;
  }

  return sql`(${sql.join([first, ...rest], sql.raw(` ${word} `))})`;
};
