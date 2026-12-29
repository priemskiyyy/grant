import { findRule } from "src/rights/findRule";
import { reach } from "src/rights/reach";
import { toTree } from "src/rights/toTree";
import { isNothing } from "src/trees/isNothing";
import { joinOr } from "src/trees/joinOr";
import type { Claim } from "src/types/Claim";
import type { Conditions } from "src/types/Conditions";
import type { Person } from "src/types/Person";
import type { Plan } from "src/types/Plan";
import type { Tree } from "src/types/Tree";

/** What each role of a person gives for one action. A role that ends is in it, because only the moment of the question knows. */
export const listClaims = (
  plan: Plan,
  { who, held }: Person,
  action: string,
): Claim[] => {
  const trees = new Map<Conditions[], Tree>();

  // Somebody with a role in a thousand channels has one rule and a thousand places.
  const read = (rule: Conditions[]) => {
    const tree =
      trees.get(rule) ??
      joinOr(
        rule.map((conditions) => toTree(conditions, { who, isNever: false })),
      );

    trees.set(rule, tree);

    return tree;
  };

  return held.flatMap((one) => {
    const rule = findRule(plan, one.role, action);
    const here = reach(plan, one.on, action);

    if (rule === null || isNothing(here)) {
      return [];
    }

    return [{ held: one, here, rule: read(rule) }];
  });
};
