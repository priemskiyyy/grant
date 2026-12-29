import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import type { Fragment } from "src/types/Fragment";
import type { Value } from "src/types/Value";

type Options = {
  found: SQLWrapper;
  values: Exclude<Value, boolean>[];
  /** None of them, instead of one of them. */
  isTurned?: boolean;
  /** Compares bytes, so nothing depends on how a column compares text. */
  isExact?: boolean;
};

/** One of the values. A list is one parameter, because D1 takes a hundred of them and somebody may be in a thousand teams. */
export const isIn = ({
  found,
  values,
  isTurned = false,
  isExact = false,
}: Options): Fragment => {
  const [first, ...rest] = values;

  const write = (part: SQLWrapper) => {
    if (!isExact) {
      return part;
    }

    return sql`cast(${part} as blob)`;
  };

  if (first === undefined) {
    return isTurned;
  }

  if (rest.length === 0) {
    return sql`${write(found)} ${sql.raw(isTurned ? "<>" : "=")} ${write(sql`${first}`)}`;
  }

  return sql`${write(found)} ${sql.raw(isTurned ? "not in" : "in")} (select ${write(sql`value`)} from json_each(${JSON.stringify(values)}))`;
};
