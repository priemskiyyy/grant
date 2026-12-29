import { sql } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import type { Cast } from "src/types/Cast";

const ITEM = sql.raw("grant_number.value");

const toOne = (number: SQLWrapper): SQL =>
  sql`(case when ${number} = 0 or abs(${number}) between 5e-324 and 1.7976931348623157e308 then ${number}::float8 when ${number} is not null then 'Infinity'::float8 end)`;

/**
 * A `numeric` as the code reads it. It may have more digits than any number of JavaScript, and Postgres stops the whole query when it cannot turn one of them. Whoever writes such a number would take the list from everybody, so it is infinity here, and nothing is sure about that.
 */
export const toFloat = {
  one: toOne,
  list: (column) =>
    sql`(case when ${column} is not null then array(select ${toOne(ITEM)} from unnest(${column}) as grant_number(value)) end)`,
} satisfies Cast;
