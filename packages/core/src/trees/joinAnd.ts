import { isNothing } from "src/trees/isNothing";
import { NOTHING } from "src/trees/NOTHING";
import type { Tree } from "src/types/Tree";

/** All of them have to hold. What cannot change the answer is left out, so that nobody gives it to a database. */
export const joinAnd = (trees: Tree[]): Tree => {
  const and = trees.flatMap((tree) => {
    if ("and" in tree) {
      return tree.and;
    }

    return [tree];
  });

  if (and.some(isNothing)) {
    return NOTHING;
  }

  const [only, ...rest] = and;

  if (only !== undefined && rest.length === 0) {
    return only;
  }

  return { and };
};
