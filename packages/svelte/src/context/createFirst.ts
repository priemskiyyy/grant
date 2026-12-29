import type { GrantProviderProps } from "../types/GrantProviderProps.js";
import type { Provided } from "../types/internal/Provided.js";

/** What a server draws, and the browser until its page is awake. */
export const createFirst = ({
  grant,
  loaded,
}: Pick<GrantProviderProps, "grant" | "loaded">): Provided["first"] => {
  if (loaded === undefined) {
    return { rights: grant.blank(), status: { status: "idle" } };
  }

  return { rights: grant.with(loaded), status: { status: "ready" } };
};
