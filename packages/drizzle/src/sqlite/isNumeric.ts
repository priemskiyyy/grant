import { sql } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";

/** A number, and not infinity. Text and bytes are larger than every number, and a column without `strict` can have them. */
export const isNumeric = (column: SQLWrapper): SQL =>
  sql`${column} > -9e999 and ${column} < 9e999`;
