import type { Desk } from "src/types/internal/Desk";
import type { LooseOptions } from "src/types/internal/LooseOptions";

/** Loads the rights for one check. A second check asks again, because the input may be a stream, and then whoever sends it decides how long there was between the two. */
export const createLoad =
  ({ grant }: Pick<LooseOptions, "grant">): Desk["load"] =>
  ({ signal }, person) =>
    grant.for(person, { ...(signal !== undefined && { signal }) });
