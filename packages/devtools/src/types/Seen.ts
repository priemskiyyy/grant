import type { Held } from "@priemskiyyy/grant";

/** One role that the screen pretends. Its end is as `see` takes it, and that is no `Date`. */
export type Seen = Omit<Held, "until"> & { until?: number | null };
