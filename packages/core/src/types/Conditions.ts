import type { Term } from "src/types/Term";

/** An object with conditions, read and checked. All of them have to hold. Without one, every object is fine. */
export type Conditions = { field: string; term: Term }[];
