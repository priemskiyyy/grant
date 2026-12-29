import { joinAnd } from "src/trees/joinAnd";
import { joinOr } from "src/trees/joinOr";
import type { Claim } from "src/types/Claim";
import type { Tree } from "src/types/Tree";

/** All roles as one tree. The places of a role stand together before its rule, so a database gets the rule once and not a thousand times. */
export const joinClaims = (claims: Claim[]): Tree => {
  const places = new Map<Tree, Tree[]>();

  for (const { here, rule } of claims) {
    const known = places.get(rule) ?? [];

    known.push(here);
    places.set(rule, known);
  }

  return joinOr(
    [...places].map(([rule, here]) => joinAnd([joinOr(here), rule])),
  );
};
