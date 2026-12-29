import { decide } from "src/trees/decide";
import type { Tree } from "src/types/Tree";

/**
 * What a tree of `where()` says about one object, without a database. A query that you make of a tree has to find the same objects.
 *
 * @example
 * ```ts
 * folders.filter((folder) => holds(rights.folder.read.where(), folder));
 * ```
 */
export const holds = (tree: Tree, row: object): boolean =>
  decide(tree, row) === "yes";
