import type { Grant, Resources } from "@priemskiyyy/grant";

/** What `orpc()` is given. */
export type OrpcGrantOptions<Rules extends Resources, Context> = {
  /** Your rules, with an `adapter` that loads the roles of somebody. */
  grant: Grant<Rules>;
  /** Who asks. `null` is a guest. Take it from the session, and never from what they sent. */
  who: (context: Context) => string | null | Promise<string | null>;
};
