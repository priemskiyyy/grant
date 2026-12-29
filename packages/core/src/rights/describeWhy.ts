import { describeDecision } from "src/rights/describeDecision";
import { describeHeld } from "src/rights/describeHeld";
import type { Check } from "src/types/Check";
import type { Why } from "src/types/Why";

const SIGNS = { yes: "+", no: "-", unclear: "?" };

/** Without a condition there is nothing to say. */
const describeWays = (ways: Check[][]) =>
  ways.flatMap((checks) => {
    if (checks.length === 0) {
      return [];
    }

    return [
      `  ${checks.map(({ rule, holds }) => `${SIGNS[holds]} ${rule}`).join(", ")}`,
    ];
  });

/**
 * An answer with every step as lines of text, for a console or for whoever answers "why can I not".
 *
 * @example
 * ```ts
 * describeWhy(rights.ticket.reply.why(ticket)).join("\n");
 * // no, never closed, for ada
 * // editor on folder f1: yes
 * //   + team is my teams
 * // never closed: forbids
 * //   + state is "closed"
 * ```
 */
export const describeWhy = ({
  decision,
  who,
  roles,
  nevers,
}: Why): string[] => [
  `${decision.status === "no" ? "no, " : ""}${describeDecision(decision)}, for ${who ?? "nobody"}`,
  ...roles.flatMap((step) => [
    `${describeHeld(step)}: ${step.says}`,
    ...describeWays(step.ways),
  ]),
  ...nevers.flatMap(({ rule, says, checks }) => [
    `never ${rule}: ${says}`,
    ...describeWays([checks]),
  ]),
];
