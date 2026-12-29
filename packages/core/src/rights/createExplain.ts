import { describeDecision } from "src/rights/describeDecision";
import type { Decision } from "src/types/Decision";
import type { DecisionOf } from "src/types/DecisionOf";
import type { Resources } from "src/types/Resources";
import type { RoleNames } from "src/types/RoleNames";
import type { RuleNames } from "src/types/RuleNames";
import type { Words } from "src/types/Words";

/**
 * Makes the function that says to people why not. A new `never` does not compile until there are words for it.
 *
 * It says nothing about a yes, and nothing is the empty text.
 *
 * @example
 * ```ts
 * export const explain = createExplain<typeof resources>({
 *   rights: () => t("One moment"),
 *   fields: ({ fields }) => `Nobody loaded ${fields.join(" and ")}`,
 *   role: ({ needs }) => t("Only for {roles}", { roles: needs.join(", ") }),
 *   row: () => t("This one is not yours"),
 *   field: ({ fields }) => t("Not {fields}", { fields: fields.join(", ") }),
 *   never: { closed: () => t("It is closed") },
 * });
 *
 * explain(rights.ticket.reply(ticket)); // "It is closed"
 * ```
 */
export function createExplain<Rules extends Resources>(
  words: Words<RuleNames<Rules>, RoleNames<Rules>>,
): (decision: DecisionOf<Rules>) => string;

export function createExplain(words: Words) {
  return (decision: Decision): string => {
    if (decision.status === "yes") {
      return "";
    }

    if (decision.because === "never") {
      // Without types somebody may have forgotten one.
      return words.never[decision.rule]?.() ?? describeDecision(decision);
    }

    if (decision.because === "role") {
      return words.role(decision);
    }

    if (decision.because === "field" || decision.because === "fields") {
      return words[decision.because](decision);
    }

    return words[decision.because]();
  };
}
