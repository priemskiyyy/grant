import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { isIn } from "src/sqlite/isIn";
import { isNumeric } from "src/sqlite/isNumeric";
import { joinAll } from "src/trees/joinAll";
import type { Fragment } from "src/types/Fragment";
import type { Value } from "src/types/Value";
import { isNumber } from "src/utils/isNumber";

/** Whole numbers in one list, and every other one on its own, because SQLite may read the last digit of a fraction in a text in another way. */
export const compareNumbers = (
  column: SQLWrapper,
  values: Value[],
): { equals: Fragment; differs: Fragment } => {
  const numbers = values.filter(isNumber);
  const whole = numbers.filter((value) => Number.isSafeInteger(value));
  const others = numbers.filter((value) => !Number.isSafeInteger(value));
  // As the code reads it: a number with too many digits is rounded.
  const rounded = sql`cast(${column} as real)`;

  return {
    equals: joinAll("or", [
      isIn({ found: column, values: whole }),
      ...others.map((value) => isIn({ found: rounded, values: [value] })),
    ]),

    differs: joinAll("and", [
      values.every(isNumber),
      isNumeric(column),
      isIn({ found: rounded, values: whole, isTurned: true }),
      ...others.map((value) =>
        isIn({ found: rounded, values: [value], isTurned: true }),
      ),
    ]),
  };
};
