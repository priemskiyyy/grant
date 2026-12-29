import type { Ask } from "@priemskiyyy/grant";
import type { SQL } from "drizzle-orm";
import type { Columns } from "src/types/Columns";
import { writeWhere } from "src/writeWhere";

/**
 * The rows that somebody may do this to, for `.where()`. It says the same as the check, also about null. Without rights it finds nothing.
 *
 * @param columns A table, a view, or an object of columns when a field is in another table.
 * @throws {GrantError} `"not loaded"` before the rights are there, and `"bad resources"` for a field without a column, or with one that the database compares in another way than the code.
 *
 * @example
 * ```ts
 * const mine = await db
 *   .select()
 *   .from(folders)
 *   .where(and(drizzle(rights.folder.read, folders), eq(folders.team, team)));
 * ```
 */
export const drizzle = <Row>(
  ask: Ask<Row, never, unknown>,
  columns: Columns<Row>,
): SQL =>
  writeWhere({
    tree: ask.where(),
    fields: ask.needs,
    columns,
  });
