import type { Kept } from "src/types/Kept";

/** One thing that a role would give, such as `"doc.change"`, and whether a role that somebody has gives it, too. */
export type Offer = { name: string; isCoveredBy: (held: Kept) => boolean };
