import type { Decision } from "src/types/Decision";
import type { NeverStep } from "src/types/NeverStep";
import type { RoleStep } from "src/types/RoleStep";

/** An answer with every step that led to it. While nobody knows the rights, there are no steps. */
export type Why = {
  decision: Decision;
  /** `null` for a guest, and while nobody knows. */
  who: string | null;
  roles: RoleStep[];
  nevers: NeverStep[];
};
