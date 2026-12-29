import type { Plain } from "@priemskiyyy/grant";

/** Comparisons of one field that belong together: one of these values, instead of a thousand times `or`. */
export type Group =
  | { field: string; op: "is" | "has"; values: Plain[] }
  | { field: string; op: "lte" | "gte"; value: number };
