import type { Leaf } from "src/types/Leaf";

/**
 * A rule with the facts of a person in it, so it is only about the object. `{ and: [] }` is every object, and `{ or: [] }` is none.
 *
 * Whoever makes a query of it: `is` has to say `true` for two nulls, a comparison with null is `false` and never null, and nobody sorts text.
 */
export type Tree = { and: Tree[] } | { or: Tree[] } | { no: Tree } | Leaf;
