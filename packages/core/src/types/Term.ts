import type { Plain } from "src/types/Plain";
import type { Ref } from "src/types/Ref";

/** One word of a condition, read and checked. `in` is an `is` with several values. */
export type Term =
  | { word: "is" | "not" | "has"; given: Ref | Plain[] }
  | { word: "lte" | "gte"; given: Ref | number[] };
