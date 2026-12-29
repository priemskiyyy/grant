import type { DecisionOf } from "@priemskiyyy/grant";
import type { resources } from "src/resources";
import { explain } from "src/web/explain";
import { showProblem } from "src/web/showProblem";

type AskButtonProps = {
  decision: DecisionOf<typeof resources>;
  onPress: () => Promise<unknown>;
  children: string;
};

/** A button that knows whether, and says why not. */
export const AskButton = ({ decision, onPress, children }: AskButtonProps) => (
  <button
    type="button"
    disabled={decision.status !== "yes"}
    title={explain(decision)}
    onClick={() => {
      onPress().catch(showProblem);
    }}
  >
    {children}
  </button>
);
