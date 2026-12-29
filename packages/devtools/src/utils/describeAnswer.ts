import { describeDecision } from "@priemskiyyy/grant";
import type { Decision } from "@priemskiyyy/grant";

/** An answer for somebody who looks for a mistake: with "no" in front, and with the roles that could. */
export const describeAnswer = (decision: Decision) => {
  if (decision.status !== "no") {
    return describeDecision(decision);
  }

  if (decision.because !== "role" || decision.needs.length === 0) {
    return `no, ${describeDecision(decision)}`;
  }

  return `no, needs ${decision.needs.join(" or ")}`;
};
