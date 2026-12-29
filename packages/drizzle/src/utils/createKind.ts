import { sql } from "drizzle-orm";
import type { SQLWrapper } from "drizzle-orm";
import type { Kind } from "src/types/Kind";

/** A column of which only null is known. `refuse` says why nothing else can be asked. */
export const createKind = (
  column: SQLWrapper,
  refuse: () => never,
  known: Partial<Kind>,
): Kind => ({
  isNull: sql`${column} is null`,
  isThere: sql`${column} is not null`,
  equals: refuse,
  differs: refuse,
  limits: refuse,
  has: refuse,
  ...known,
});
