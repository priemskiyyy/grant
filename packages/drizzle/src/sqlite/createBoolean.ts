import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import { joinAll } from "src/trees/joinAll";
import type { ComparedKind } from "src/types/ComparedKind";

/** A column that Drizzle reads as true or false. Only `1` is true. */
export const createBoolean = (column: SQLWrapper): ComparedKind => ({
  equals: (values) =>
    joinAll("or", [
      values.includes(true) && sql`${column} = 1`,
      values.includes(false) && sql`${column} <> 1`,
    ]),

  differs: (values) =>
    joinAll("and", [
      values.every((value) => typeof value === "boolean"),
      !values.includes(true) || sql`${column} <> 1`,
      !values.includes(false) || sql`${column} = 1`,
    ]),
});
