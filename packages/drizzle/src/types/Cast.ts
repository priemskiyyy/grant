import type { SQL, SQLWrapper } from "drizzle-orm";

/** Turns a column into what the driver reads, one value or a list of them. */
export type Cast = {
  one: (column: SQLWrapper) => SQL;
  list: (column: SQLWrapper) => SQL;
};
