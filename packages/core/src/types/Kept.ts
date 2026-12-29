import type { Held } from "src/types/Held";

/** One role of somebody, read and checked. What does not end has no `until`. */
export type Kept = Omit<Held, "until"> & { until?: number };
