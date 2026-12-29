import { decide } from "src/trees/decide";
import type { Tree } from "src/types/Tree";

/** The fields that a rule looks at and cannot compare, when it is `unclear` because of them. */
export const listUnclear = (tree: Tree, row: object): string[] => {
  if (decide(tree, row) !== "unclear") {
    return [];
  }

  if ("and" in tree) {
    return tree.and.flatMap((one) => listUnclear(one, row));
  }

  if ("or" in tree) {
    return tree.or.flatMap((one) => listUnclear(one, row));
  }

  if ("no" in tree) {
    return listUnclear(tree.no, row);
  }

  return [tree.field];
};
