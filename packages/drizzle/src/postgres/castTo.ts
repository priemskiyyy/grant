import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import type { Cast } from "src/types/Cast";

/** The column in another type, or as it is. */
export const castTo = (...types: string[]): Cast => {
  const createCast = (suffix: string) => {
    const casts = types.map((type) => `::${type}${suffix}`).join("");

    return (column: SQLWrapper) => sql`${column}${sql.raw(casts)}`;
  };

  return { one: createCast(""), list: createCast("[]") };
};
