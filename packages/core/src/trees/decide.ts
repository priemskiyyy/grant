import { decideLeaf } from "src/trees/decideLeaf";
import type { Tree } from "src/types/Tree";
import type { Verdict } from "src/types/Verdict";

const OPPOSITE: { yes: "no"; no: "yes"; unclear: "unclear" } = {
  yes: "no",
  no: "yes",
  unclear: "unclear",
};

/** One answer that settles it, or `unclear` when one is, or the other answer. */
const settle = (
  trees: Tree[],
  row: object,
  settling: "yes" | "no",
): Verdict => {
  let isUnclear = false;

  for (const tree of trees) {
    const verdict = decide(tree, row);

    if (verdict === settling) {
      return settling;
    }

    isUnclear = isUnclear || verdict === "unclear";
  }

  if (isUnclear) {
    return "unclear";
  }

  return OPPOSITE[settling];
};

/** What a rule says about an object. An object without a field is only `unclear` when that field decides. */
export const decide = (tree: Tree, row: object): Verdict => {
  if ("and" in tree) {
    return settle(tree.and, row, "no");
  }

  if ("or" in tree) {
    return settle(tree.or, row, "yes");
  }

  if ("no" in tree) {
    return OPPOSITE[decide(tree.no, row)];
  }

  return decideLeaf(tree, row);
};
