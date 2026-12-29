import { sql } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import { writeArray } from "src/postgres/writeArray";
import { joinAll } from "src/trees/joinAll";
import type { Codec } from "src/types/Codec";
import type { Kind } from "src/types/Kind";
import type { PostgresType } from "src/types/PostgresType";
import type { Value } from "src/types/Value";
import { isValue } from "src/utils/isValue";

/** A column with a list, such as `text[]`. */
export const createList = (
  column: SQLWrapper,
  { of, yes, no }: PostgresType,
): Partial<Kind> => {
  const overlaps = ({ type, cast, keep }: Codec, values: Value[]): SQL =>
    sql`${cast.list(column)} && ${writeArray(keep(values), type)}`;

  // Postgres keeps lists of lists in the same column. It looks through them, and stops when it is asked where something is.
  const isFlat = sql`coalesce(array_ndims(${column}), 1) = 1`;
  const place = sql`(case when ${isFlat} then array_position(${column}, null) end)`;

  // Drizzle reads a null in a list of large numbers as zero, so nothing with one in it is sure.
  const isNullable = of !== "number";

  return {
    has: (given, wanted) => {
      const values = given.filter(isValue);
      const hasNull = given.includes(null);

      if (wanted === "yes") {
        return joinAll("and", [
          isFlat,
          joinAll("or", [
            hasNull && isNullable && sql`${place} is not null`,
            ...yes.map(
              (codec) =>
                codec.keep(values).length > 0 && overlaps(codec, values),
            ),
          ]),
        ]);
      }

      if (values.length === 0) {
        return sql`(${column} is not null and ${place} is null)`;
      }

      return joinAll("and", [
        values.every((value) => typeof value === of),
        isFlat,
        (isNullable && !hasNull) || sql`${place} is null`,
        sql`not (${overlaps(no, values)})`,
      ]);
    },
  };
};
