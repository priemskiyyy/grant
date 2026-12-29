import type { Held } from "@priemskiyyy/grant";

/** One role that this person has, and what is wrong with it. */
export type HeldNow = {
  held: Held;
  /** Its `until` has passed, so it gives nothing. */
  isOver: boolean;
  /** Names in it that the code does not know. They give nothing. */
  unknown: string[];
};
