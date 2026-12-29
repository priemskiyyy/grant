import type { Check } from "src/types/Check";

/** What one rule under `never` does for one question. It forbids when every check holds, and nobody passes an `unclear` one. */
export type NeverStep = {
  rule: string;
  says: "forbids" | "lets it pass" | "unclear";
  checks: Check[];
};
