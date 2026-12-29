import type { Plain } from "@priemskiyyy/grant";
import type { Fragment } from "src/types/Fragment";
import type { Value } from "src/types/Value";
import type { Wanted } from "src/types/Wanted";
import type { SQL } from "drizzle-orm";

/**
 * How one column is compared, so that a query says the same as the code. It is true or not true. Null counts as not true, because nothing is ever turned around: what must not be is asked for on its own.
 */
export type Kind = {
  isNull: SQL;
  isThere: SQL;
  /** It is one of these. */
  equals: (values: Value[]) => Fragment;
  /** It is there, and surely none of these. */
  differs: (values: Value[]) => Fragment;
  /** It is a number, and surely in the limit (`yes`) or beyond it (`no`). */
  limits: (op: "lte" | "gte", limit: number, wanted: Wanted) => Fragment;
  /** It is a list, and surely has one of these (`yes`) or none (`no`). */
  has: (values: Plain[], wanted: Wanted) => Fragment;
};
