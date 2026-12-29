import type { Held } from "@priemskiyyy/grant";
import { describeHeld } from "@priemskiyyy/grant";

/** What the screen pretends, in a few words. */
export const describeSeen = (seen: Held[]) =>
  seen.map(describeHeld).join(", ") || "somebody without a role";
