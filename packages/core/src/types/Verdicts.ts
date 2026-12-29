import type { ActionOf } from "src/types/ActionOf";
import type { Resource } from "src/types/Resource";
import type { RoleNameOf } from "src/types/RoleNameOf";
import type { RuleNameOf } from "src/types/RuleNameOf";

/** `"never"` may name the rule. An action without rules is never forbidden by one. */
type Expected<Rule extends string> =
  | "yes"
  | "role"
  | "row"
  | ([Rule] extends [never] ? never : "never" | `never ${Rule}`);

/** What a person decided for every role and every action. Whoever has no role is `nobody`. */
export type Verdicts<One extends Resource> = {
  [Role in RoleNameOf<One> | "nobody"]: {
    [Action in ActionOf<One>]: Expected<RuleNameOf<One, Action>>;
  };
};
