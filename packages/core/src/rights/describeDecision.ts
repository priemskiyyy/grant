import type { Decision } from "src/types/Decision";

/** A decision in a word or two, such as `never closed`. */
export const describeDecision = (decision: Decision): string => {
  if (decision.status === "yes") {
    return "yes";
  }

  if (decision.status === "unknown") {
    if (decision.because === "rights") {
      return "unknown rights";
    }

    return `unknown fields ${decision.fields.join(", ")}`;
  }

  if (decision.because === "never") {
    return `never ${decision.rule}`;
  }

  if (decision.because === "field") {
    return `field ${decision.fields.join(", ")}`;
  }

  return decision.because;
};
