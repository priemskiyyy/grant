import { ALL } from "src/trees/ALL";
import { isAll } from "src/trees/isAll";
import type { Tree } from "src/types/Tree";

/** One of them is enough. What cannot change the answer is left out, so that nobody gives it to a database. */
export const joinOr = (trees: Tree[]): Tree => {
  const or = trees.flatMap((tree) => {
    if ("or" in tree) {
      return tree.or;
    }

    return [tree];
  });

  if (or.some(isAll)) {
    return ALL;
  }

  const [only, ...rest] = or;

  if (only !== undefined && rest.length === 0) {
    return only;
  }

  return { or };
};
