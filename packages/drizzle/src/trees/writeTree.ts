import type { Tree } from "@priemskiyyy/grant";
import { groupLeaves } from "src/trees/groupLeaves";
import { joinAll } from "src/trees/joinAll";
import { writeGroup } from "src/trees/writeGroup";
import type { Fragment } from "src/types/Fragment";
import type { Kind } from "src/types/Kind";
import type { Wanted } from "src/types/Wanted";

type Find = (field: string) => Kind;

/**
 * Writes a tree so that there is no `not` in it. A database turns null into null, so with `not` a row that says too little would pass a `never`. What has to be a "no" is asked for as one.
 */
export const writeTree = (tree: Tree, wanted: Wanted, find: Find): Fragment => {
  if ("no" in tree) {
    return writeTree(tree.no, wanted === "yes" ? "no" : "yes", find);
  }

  if ("and" in tree) {
    return joinAll(
      wanted === "yes" ? "and" : "or",
      tree.and.map((one) => writeTree(one, wanted, find)),
    );
  }

  const { branches, groups } = groupLeaves("or" in tree ? tree.or : [tree]);

  return joinAll(wanted === "yes" ? "or" : "and", [
    ...groups.map((group) => writeGroup(find(group.field), group, wanted)),
    ...branches.map((one) => writeTree(one, wanted, find)),
  ]);
};
