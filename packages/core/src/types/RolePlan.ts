import type { Conditions } from "src/types/Conditions";

/** What a role may do. One of the conditions has to hold, and one without any is "always". */
export type RolePlan = {
  isEverything: boolean;
  rules: Map<string, Conditions[]>;
};
