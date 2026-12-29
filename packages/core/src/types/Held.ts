import type { CustomRole } from "src/types/CustomRole";
import type { Place } from "src/types/Place";

/** One role that somebody has, as it comes from a database. `until` is a moment in milliseconds, because a `Date` does not survive JSON. Without it, or with null, the role does not end. */
export type Held = {
  role: string | CustomRole;
  on: Place;
  until?: number | null;
};
