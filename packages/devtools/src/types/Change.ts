import type { Kept } from "@priemskiyyy/grant";

/** Something that happened to the rights of this app, and when. */
export type Change = { at: number } & (
  | { type: "person"; who: string | null }
  | { type: "given" | "taken"; held: Kept }
  /** They could not be loaded. Once, and not for every try. */
  | { type: "failed"; message: string }
  | { type: "recovered" }
);
