import type { Plain } from "src/types/Plain";

/** One comparison. `has` is about a list. */
export type Leaf =
  | { field: string; op: "is"; value: Plain }
  | { field: string; op: "has"; value: Plain }
  | { field: string; op: "lte" | "gte"; value: number };
