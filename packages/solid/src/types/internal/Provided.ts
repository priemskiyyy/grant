import type { Grant } from "@priemskiyyy/grant";
import type { Accessor } from "solid-js";
import type { Moment } from "src/types/internal/Moment";
import type { RegisteredRules } from "src/types/RegisteredRules";

/** What a provider hands down. */
export type Provided = {
  /** The one of now, because a provider can get another one. */
  getGrant: Accessor<Grant<RegisteredRules>>;
  /** What a server draws, and what its page says while it wakes up. */
  first: Moment;
  /** What the Grant says now. */
  now: Accessor<Moment>;
};
