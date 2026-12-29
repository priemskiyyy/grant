import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { writeArray } from "src/postgres/writeArray";
import { joinAll } from "src/trees/joinAll";
import type { Fragment } from "src/types/Fragment";
import type { ComparedKind } from "src/types/ComparedKind";
import type { PostgresType } from "src/types/PostgresType";
import type { Value } from "src/types/Value";
import { SIGNS } from "src/utils/SIGNS";

type Compared = {
  found: SQLWrapper;
  values: Value[];
  type: string;
};

// `=` and not `is not distinct from`, which uses no index. Null makes it null, and that is not true.
const isOneOf = ({ found, values, type }: Compared): Fragment => {
  const [first, ...rest] = values;

  if (first === undefined) {
    return false;
  }

  if (rest.length === 0) {
    return sql`${found} = ${first}::${sql.raw(type)}`;
  }

  return sql`${found} = any(${writeArray(values, type)})`;
};

const isNoneOf = ({ found, values, type }: Compared): Fragment => {
  const [first, ...rest] = values;

  if (first !== undefined && rest.length === 0) {
    return sql`${found} <> ${first}::${sql.raw(type)}`;
  }

  return sql`${found} <> all(${writeArray(values, type)})`;
};

/** A column with one value. */
export const createScalar = (
  column: SQLWrapper,
  { of, yes, no, order }: PostgresType,
): ComparedKind => {
  const compared: ComparedKind = {
    equals: (values) =>
      joinAll(
        "or",
        yes.map(({ cast, keep, type }) =>
          isOneOf({ found: cast.one(column), values: keep(values), type }),
        ),
      ),

    // A number and a text are not different, but unclear.
    differs: (values) =>
      values.every((value) => typeof value === of) &&
      isNoneOf({
        found: no.cast.one(column),
        values: no.keep(values),
        type: no.type,
      }),
  };

  if (order === "none") {
    return compared;
  }

  return {
    ...compared,
    limits: (op, limit, wanted) => {
      const sign = SIGNS[op][wanted];
      const border = op === "lte" ? Math.floor(limit) : Math.ceil(limit);

      // Between two whole numbers there is none, and with a whole one an index helps.
      if (order === "whole" && Number.isSafeInteger(border)) {
        return sql`${column} ${sql.raw(sign)} ${border}::bigint`;
      }

      const found = no.cast.one(column);

      // Infinity is no number for a rule, and `NaN` is the largest one for Postgres.
      const edge = sign.startsWith("<")
        ? sql`${found} > '-Infinity'::float8`
        : sql`${found} < 'Infinity'::float8`;

      return sql`(${found} ${sql.raw(sign)} ${limit}::float8 and ${edge})`;
    },
  };
};
