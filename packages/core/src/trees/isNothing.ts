import type { Tree } from "src/types/Tree";

export const isNothing = (tree: Tree): boolean =>
  "or" in tree && tree.or.length === 0;
