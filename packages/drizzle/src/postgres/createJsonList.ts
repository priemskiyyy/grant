import type { Plain } from "@priemskiyyy/grant";
import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { createJson } from "src/postgres/createJson";
import { toFloat } from "src/postgres/toFloat";
import { writeArray } from "src/postgres/writeArray";
import { joinAll } from "src/trees/joinAll";
import type { Fragment } from "src/types/Fragment";
import type { Kind } from "src/types/Kind";
import type { Value } from "src/types/Value";
import { isNumber } from "src/utils/isNumber";
import { isText } from "src/utils/isText";
import { isValue } from "src/utils/isValue";
import { isKeepable } from "src/utils/isKeepable";

const ITEM = sql.raw("grant_item.value");

/** Writes values as JSON. Postgres refuses a text with a zero in it, so there is none in a column. */
const writeJson = (values: Plain[], isList: boolean) =>
  values.flatMap((value) => {
    if (isText(value) && !isKeepable(value)) {
      return [];
    }

    return [JSON.stringify(isList ? [value] : value)];
  });

/** An item that is surely none of these. An item of another type is not different, but unclear. */
const writeOther = (values: Value[]): Fragment => {
  const [first] = values;

  if (first === undefined) {
    return true;
  }

  if (values.some((value) => typeof value !== typeof first)) {
    return false;
  }

  if (isNumber(first)) {
    // As the code reads it: a number with too many digits is rounded.
    const number = toFloat.one(sql`(${ITEM} #>> '{}')::numeric`);

    return sql`(case jsonb_typeof(${ITEM}) when 'number' then ${number} <> all(${writeArray([...values, "Infinity"], "float8")}) else false end)`;
  }

  const items = writeJson(values, false);

  return sql`(jsonb_typeof(${ITEM}) = ${typeof first}::text and ${ITEM} <> all(${writeArray(items, "jsonb")}))`;
};

/** A column of `jsonb` with a list in it. */
export const createJsonList = (column: SQLWrapper): Partial<Kind> => {
  const isList = sql`jsonb_typeof(${column}) = 'array'`;

  return {
    ...createJson(column, "jsonb"),

    has: (values, wanted) => {
      if (wanted === "yes") {
        const contains = writeJson(values, true).map(
          (list) => sql`${column} @> ${list}::text::jsonb`,
        );

        return joinAll("and", [isList, joinAll("or", contains)]);
      }

      const other = writeOther(values.filter(isValue));
      const isNull = sql`${ITEM} = 'null'::jsonb`;

      if (other === false) {
        return false;
      }

      const isFine = values.includes(null)
        ? joinAll("and", [sql`${ITEM} <> 'null'::jsonb`, other])
        : joinAll("or", [isNull, other]);

      // `jsonb_array_elements` stops at anything that is no list, whatever stands beside it.
      return sql`(${isList} and not exists (select 1 from jsonb_array_elements(case when ${isList} then ${column} else '[]'::jsonb end) as grant_item(value) where not ${isFine}))`;
    },
  };
};
