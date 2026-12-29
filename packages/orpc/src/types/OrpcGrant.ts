import type { Resources } from "@priemskiyyy/grant";
import type { OrpcNeeds } from "src/types/OrpcNeeds";
import type { OrpcRights } from "src/types/OrpcRights";

/** What `orpc()` gives you. */
export type OrpcGrant<Rules extends Resources, Context> = {
  /** In front of a procedure that does something with one object. */
  needs: OrpcNeeds<Rules, Context>;
  /** In front of a procedure that has no object to check, such as a list. It fails with `SERVICE_UNAVAILABLE` when nobody knows the rights. */
  rights: OrpcRights<Rules, Context>;
};
