import { decide } from "src/trees/decide";
import type { Claim } from "src/types/Claim";

/** What one role says about one object. A field that nobody can read is only a doubt when it decides. */
export const judge = (
  { here, rule }: Claim,
  row: object,
): "yes" | "unclear" | "another place" | "not this row" => {
  const isHere = decide(here, row);

  if (isHere === "no") {
    return "another place";
  }

  const holds = decide(rule, row);

  if (holds === "no") {
    return "not this row";
  }

  if (isHere === "unclear" || holds === "unclear") {
    return "unclear";
  }

  return "yes";
};
