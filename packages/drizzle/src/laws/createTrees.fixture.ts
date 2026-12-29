import type { Tree } from "@priemskiyyy/grant";
import fc from "fast-check";

/** Random trees of these questions, a few levels deep. */
export const createTrees = (leaves: Tree[]): fc.Arbitrary<Tree> => {
  const { tree } = fc.letrec<{ tree: Tree; branch: Tree }>((tie) => {
    const some = fc.array(tie("tree"), { maxLength: 4 });

    return {
      tree: fc.oneof(
        { depthSize: "small", withCrossShrink: true },
        fc.constantFrom(...leaves),
        tie("branch"),
      ),
      branch: fc.oneof(
        some.map((and): Tree => ({ and })),
        some.map((or): Tree => ({ or })),
        tie("tree").map((no): Tree => ({ no })),
      ),
    };
  });

  return tree;
};
