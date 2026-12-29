import type { Cast } from "src/types/Cast";
import type { Value } from "src/types/Value";

/** How values are written for Postgres. */
export type Codec = {
  type: string;
  /** What the column is turned into first, and then no index helps. */
  cast: Cast;
  /** The values that a column can be equal to. */
  keep: (values: Value[]) => Value[];
};
