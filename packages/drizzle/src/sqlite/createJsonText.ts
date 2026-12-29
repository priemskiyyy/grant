import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import type { Kind } from "src/types/Kind";

const SPACES = sql.raw("char(32, 9, 10, 13)");

/**
 * A column with the text of some JSON in it. The null of JSON is null for the code.
 *
 * Only the text is looked at. SQLite stops the whole query at JSON that is broken, or deeper than it likes, and then one row would take the list from everybody.
 */
export const createJsonText = (
  column: SQLWrapper,
): Pick<Kind, "isNull" | "isThere"> => {
  const found = sql`trim(cast(${column} as text), ${SPACES})`;

  return {
    isNull: sql`(${column} is null or ${found} = 'null')`,
    // Some decoders drop the mark at the beginning of a text, so nobody is sure what is behind it.
    isThere: sql`(${found} <> 'null' and ${found} not like char(65279) || '%')`,
  };
};
