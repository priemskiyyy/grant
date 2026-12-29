import type { Plain } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { compareNumbers } from "src/sqlite/compareNumbers";
import { createJsonText } from "src/sqlite/createJsonText";
import { isIn } from "src/sqlite/isIn";
import { joinAll } from "src/trees/joinAll";
import type { Fragment } from "src/types/Fragment";
import type { Kind } from "src/types/Kind";
import type { Wanted } from "src/types/Wanted";
import { isNumber } from "src/utils/isNumber";
import { isText } from "src/utils/isText";
import { isWellFormed } from "src/utils/isWellFormed";

const VALUE = sql.raw("grant_item.value");
const TYPE = sql.raw("grant_item.type");

/** An item that is one of the values (`yes`), or surely none of them (`no`). SQLite keeps `true` as 1, so the type is always asked for as well. */
const writeItem = (values: Plain[], wanted: Wanted): Fragment => {
  const texts = values.filter(isText).filter(isWellFormed);
  const numbers = compareNumbers(VALUE, values.filter(isNumber));
  const booleans = values.filter((value) => typeof value === "boolean");
  const isNumeric = sql`${TYPE} in ('integer', 'real')`;

  if (wanted === "yes") {
    return joinAll("or", [
      values.includes(null) && sql`${TYPE} = 'null'`,
      joinAll("and", [
        sql`${TYPE} = 'text'`,
        isIn({ found: VALUE, values: texts }),
      ]),
      joinAll("and", [isNumeric, numbers.equals]),
      ...booleans.map((value) => sql`${TYPE} = ${`${value}`}`),
    ]);
  }

  const others = values.filter((value) => value !== null);

  if (others.length === 0) {
    return sql`${TYPE} <> 'null'`;
  }

  return joinAll("or", [
    !values.includes(null) && sql`${TYPE} = 'null'`,
    others.every(isText) &&
      joinAll("and", [
        sql`${TYPE} = 'text'`,
        isIn({ found: VALUE, values: texts, isTurned: true }),
      ]),
    others.every(isNumber) && joinAll("and", [isNumeric, numbers.differs]),
    others.every((value) => typeof value === "boolean") &&
      joinAll("and", [
        sql`${TYPE} in ('true', 'false')`,
        ...booleans.map((value) => sql`${TYPE} <> ${`${value}`}`),
      ]),
  ]);
};

/** A column of text with a list of JSON in it. */
export const createJsonList = (column: SQLWrapper): Partial<Kind> => {
  // SQLite stops the whole query at JSON that is broken, or deeper than it likes.
  const isReadable = sql`json_valid(${column})`;
  const isList = sql`(case when ${isReadable} then json_type(${column}) end) = 'array'`;
  const items = sql`json_each(case when ${isReadable} then ${column} end)`;

  return {
    ...createJsonText(column),

    has: (values, wanted) => {
      const item = writeItem(values, wanted);

      if (item === false) {
        return false;
      }

      if (wanted === "yes") {
        return sql`(${isList} and exists (select 1 from ${items} as grant_item where ${item}))`;
      }

      return sql`(${isList} and not exists (select 1 from ${items} as grant_item where not ${item}))`;
    },
  };
};
