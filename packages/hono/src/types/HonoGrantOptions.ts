import type { Grant, Resources } from "@priemskiyyy/grant";
import type { Context, Env } from "hono";

/** What `hono()` is given. */
export type HonoGrantOptions<Rules extends Resources, TEnv extends Env> = {
  /** Your rules, with an `adapter` that loads the roles of somebody. */
  grant: Grant<Rules>;
  /** Who asks. `null` is a guest. Take it from the session, and never from what they sent. */
  who: (context: Context<TEnv>) => string | null | Promise<string | null>;
};
