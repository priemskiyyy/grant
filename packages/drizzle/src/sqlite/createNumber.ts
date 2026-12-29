import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { compareNumbers } from "src/sqlite/compareNumbers";
import { isNumeric } from "src/sqlite/isNumeric";
import type { ComparedKind } from "src/types/ComparedKind";
import { SIGNS } from "src/utils/SIGNS";

/** A column with numbers. */
export const createNumber = (column: SQLWrapper): ComparedKind => ({
  // D1 sends infinity as null, so the code would call it nothing.
  isThere: sql`${column} not in (9e999, -9e999)`,

  equals: (values) => compareNumbers(column, values).equals,
  differs: (values) => compareNumbers(column, values).differs,

  limits: (op, limit, wanted) => {
    const sign = SIGNS[op][wanted];

    const found = Number.isSafeInteger(Math.trunc(limit))
      ? column
      : sql`cast(${column} as real)`;

    return sql`(${found} ${sql.raw(sign)} ${limit} and ${isNumeric(column)})`;
  },
});
