import { sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

/** The columns of a query that asks several conditions about every row. */
export const listConditions = (conditions: SQL[]): { [name: string]: SQL } =>
  Object.fromEntries(
    conditions.map((condition, index) => [`${index}`, sql`(${condition})`]),
  );
