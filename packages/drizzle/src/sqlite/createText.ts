import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { isIn } from "src/sqlite/isIn";
import { joinAll } from "src/trees/joinAll";
import type { ComparedKind } from "src/types/ComparedKind";
import type { Value } from "src/types/Value";
import { isKeepable } from "src/utils/isKeepable";
import { isText } from "src/utils/isText";

const keep = (values: Value[]) => values.filter(isText).filter(isKeepable);

/** A column with text. */
export const createText = (column: SQLWrapper): ComparedKind => ({
  equals: (given) => {
    const values = keep(given);

    return joinAll("and", [
      // For the index. With `nocase` on the column, `A` is `a` here and not in the code. With `collate` in the query, SQLite reads the whole table for an `or`.
      isIn({ found: column, values }),
      isIn({ found: column, values, isExact: true }),
    ]);
  },

  differs: (values) =>
    joinAll("and", [
      // A number and a text are not different, but unclear.
      values.every(isText),
      // Without `strict`, there may be bytes in it.
      sql`typeof(${column}) = 'text'`,
      // Node reads a text up to its first zero, so the code would see the beginning of it.
      sql`instr(${column}, char(0)) = 0`,
      isIn({
        found: column,
        values: keep(values),
        isTurned: true,
        isExact: true,
      }),
    ]),
});
