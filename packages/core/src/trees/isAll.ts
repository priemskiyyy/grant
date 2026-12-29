import type { Tree } from "src/types/Tree";

export const isAll = (tree: Tree): boolean =>
  "and" in tree && tree.and.length === 0;
