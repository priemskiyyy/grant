import type { Kind } from "src/types/Kind";

/** What is known of a column with one value. */
export type ComparedKind = Pick<Kind, "equals" | "differs"> & Partial<Kind>;
