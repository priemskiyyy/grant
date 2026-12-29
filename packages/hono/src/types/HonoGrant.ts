import type { Resources } from "@priemskiyyy/grant";
import type { Env } from "hono";
import type { HonoNeeds } from "src/types/HonoNeeds";
import type { HonoRights } from "src/types/HonoRights";

/** What `hono()` gives you. */
export type HonoGrant<Rules extends Resources, TEnv extends Env> = {
  /** In front of a route that does something with one object. */
  needs: HonoNeeds<Rules, TEnv>;
  /** In front of a route that has no object to check, such as a list. It says 503 when nobody knows the rights. */
  rights: HonoRights<Rules>;
};
