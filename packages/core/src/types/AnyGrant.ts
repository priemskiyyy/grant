import type { Held } from "src/types/Held";
import type { Resources } from "src/types/Resources";
import type { Who } from "src/types/Who";

/** The part of a grant that the testing helpers need, for rules that nobody knows here. */
export type AnyGrant = {
  resources: Resources;
  with: (loaded: { who: Who | null; held: Held[] }) => object;
};
