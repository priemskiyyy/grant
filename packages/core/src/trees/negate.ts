import { ALL } from "src/trees/ALL";
import { isAll } from "src/trees/isAll";
import { isNothing } from "src/trees/isNothing";
import { NOTHING } from "src/trees/NOTHING";
import type { Tree } from "src/types/Tree";

export const negate = (tree: Tree): Tree => {
  if (isAll(tree)) {
    return NOTHING;
  }

  if (isNothing(tree)) {
    return ALL;
  }

  return { no: tree };
};
