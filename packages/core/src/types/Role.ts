import type { Rule } from "src/types/Rule";

/** What a role may do. `"everything"` is also what `can` gets later, and every field of `only`. */
export type Role<Row, Action extends string, Me> =
  "everything" | Action[] | { [Name in Action]?: Rule<Row, Me> };
