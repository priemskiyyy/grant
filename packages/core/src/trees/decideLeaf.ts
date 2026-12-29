import { compareList } from "src/trees/compareList";
import { compareNumber } from "src/trees/compareNumber";
import { compareValue } from "src/trees/compareValue";
import type { Leaf } from "src/types/Leaf";
import type { Verdict } from "src/types/Verdict";

export const decideLeaf = (leaf: Leaf, row: object): Verdict => {
  const found: unknown = Reflect.get(row, leaf.field);

  if (leaf.op === "is") {
    return compareValue(found, leaf.value);
  }

  if (leaf.op === "has") {
    return compareList(found, leaf.value);
  }

  return compareNumber(found, leaf.op, leaf.value);
};
