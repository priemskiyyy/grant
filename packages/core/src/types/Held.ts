import type { CustomRole } from "src/types/CustomRole";
import type { Place } from "src/types/Place";

/** One role that somebody has, as it comes from a database. `until` is a `Date` or a moment in milliseconds. JSON makes a text of a `Date`, so send the milliseconds. Without it, or with null, the role does not end. */
export type Held = {
  role: string | CustomRole;
  on: Place;
  until?: number | Date | null;
};
