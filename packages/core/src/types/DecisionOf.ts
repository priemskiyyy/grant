import type { Decision } from "src/types/Decision";
import type { Resources } from "src/types/Resources";
import type { RoleNames } from "src/types/RoleNames";
import type { RuleNames } from "src/types/RuleNames";

/**
 * Any answer of your rules, for what takes all of them, such as a button that says why not.
 *
 * @example
 * ```ts
 * type AskButtonProps = { decision: DecisionOf<typeof resources> };
 * ```
 */
export type DecisionOf<Rules extends Resources> = Decision<
  RuleNames<Rules>,
  RoleNames<Rules>
>;
